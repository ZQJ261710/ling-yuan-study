import sqlite3
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import Field, StringConstraints

from . import ai, owner_kernel, store, yui_bridge
from .core import current_user, db, equal, initialize, password_digest, settings, token_for
from .store import Changes, Identifier, Input, Merge, Offset, Preferences, Session, Task


@asynccontextmanager
async def lifespan(app):
    initialize()
    await yui_bridge.bridge.start()
    try:
        yield
    finally:
        await yui_bridge.bridge.stop()


app = FastAPI(title="Ling Yuan Study", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[s.strip().rstrip("/") for s in settings().get("CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173").split(",") if s.strip() and s.strip() != "*"],
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(ai.router, prefix="/api")
app.include_router(owner_kernel.router, prefix="/api")
User = Annotated[int, Depends(current_user)]


@app.middleware("http")
async def private_api(request: Request, call_next):
    length = request.headers.get("content-length", "0")
    if not length.isdecimal() or int(length) > 2_000_000:
        return JSONResponse({"detail": "请求体过大"}, status_code=413)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(RequestValidationError)
async def invalid(request, exc):
    # FastAPI 默认的错误体会回显输入值，包括密码。
    return JSONResponse({"detail": "请检查输入格式和长度"}, status_code=422)


class Login(Input):
    username: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=40,
                                             pattern=r"^[\w.-]+$")]
    password: str = Field(min_length=8, max_length=256)


class Registration(Login):
    nickname: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=24)]
    invite_code: str = Field(default="", max_length=256)


def authenticated(c, uid):
    return {"access_token": token_for(uid), "token_type": "bearer", "user": store.profile(c, uid)}


@app.get("/api/health")
async def health():
    return {"ok": True}


@app.post("/api/auth/register")
async def register(body: Registration):
    invite = settings().get("INVITE_CODE")
    if invite and not equal(invite, body.invite_code):
        raise HTTPException(403, "邀请码不正确")
    hashed = await password_digest(body.password)
    with db(True) as c:
        try:
            uid = c.execute("INSERT INTO users(username,nickname,password_hash) VALUES (?,?,?)",
                            (body.username.casefold(), body.nickname, hashed)).lastrowid
        except sqlite3.IntegrityError:
            raise HTTPException(409, "这个代号已经有人用了") from None
        c.execute("INSERT INTO user_memory(user_id) VALUES(?)", (uid,))
        return authenticated(c, uid)


@app.post("/api/auth/login")
async def login(body: Login):
    with db() as c:
        user = c.execute("SELECT id,password_hash FROM users WHERE username=?",
                         (body.username.casefold(),)).fetchone()
    digest = await password_digest(body.password, user["password_hash"] if user else None)
    if not user or not equal(user["password_hash"], digest):
        raise HTTPException(401, "代号或密码不正确")
    with db() as c:
        return authenticated(c, user["id"])


@app.get("/api/auth/me")
async def me(uid: User):
    with db() as c:
        return store.profile(c, uid)


@app.patch("/api/auth/preferences")
async def prefs(uid: User, body: Preferences):
    with db(True) as c:
        store.preferences(c, uid, body)
        return store.profile(c, uid)


@app.post("/api/sync/merge")
def sync(uid: User, body: Merge, tz_offset: Offset = 0):
    with db(True) as c:
        return store.merge(c, uid, body, tz_offset)


@app.get("/api/tasks")
def tasks(uid: User):
    with db() as c:
        return store.get_tasks(c, uid)


@app.post("/api/tasks")
def add_task(uid: User, body: Task):
    with db(True) as c:
        if not store.create_task(c, uid, body):
            raise HTTPException(409, "任务编号重复")
        return store.find_task(c, uid, body.id)


@app.patch("/api/tasks")
@app.patch("/api/tasks/{task_id}")
def patch_task(uid: User, task_id: Identifier, body: Changes):
    with db(True) as c:
        store.update_task(c, uid, task_id, body)
        return store.find_task(c, uid, task_id)


@app.delete("/api/tasks")
@app.delete("/api/tasks/{task_id}")
def remove_task(uid: User, task_id: Identifier):
    with db(True) as c:
        if not store.delete_task(c, uid, task_id):
            raise HTTPException(404, "没有找到任务")
        return {"deleted": task_id}


@app.get("/api/sessions")
def sessions(uid: User, tz_offset: Offset = 0, limit: int = Query(100, ge=1, le=500),
             offset: int = Query(0, ge=0)):
    with db() as c:
        return store.ledger(c, uid, tz_offset, limit, offset)


@app.post("/api/sessions")
def complete(uid: User, body: Session, tz_offset: Offset = 0):
    with db(True) as c:
        inserted = store.record(c, uid, body, tz_offset)
        return {"id": body.id, "inserted": inserted, **store.ledger(c, uid, tz_offset, 100)}
