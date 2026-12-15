import asyncio
import hashlib
import hmac
import os
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

import jwt
from dotenv import dotenv_values
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.getenv("LINGYUAN_DATA_DIR", ROOT / "data"))
ENV = Path(os.getenv("LINGYUAN_ENV", ROOT / ".env"))


def settings():
    # 运行环境优先；整份读取，避免一次调用混用两个服务商的地址和密钥。
    return {**dotenv_values(ENV, interpolate=False), **os.environ}


def signing_key():
    configured = settings().get("JWT_SECRET")
    if configured:
        if len(configured.encode()) < 32:
            raise RuntimeError("JWT_SECRET must be at least 32 bytes")
        return configured
    DATA.mkdir(mode=0o700, parents=True, exist_ok=True)
    path = DATA / ".jwt-key"
    if not path.exists():
        with os.fdopen(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as f:
            f.write(secrets.token_hex(32))
    key = path.read_text().strip()
    if len(key) < 32:
        raise RuntimeError("Invalid signing key")
    return key


SECRET = signing_key()
AUTH = HTTPBearer(auto_error=False)
HASH_WORKERS = asyncio.Semaphore(2)


@contextmanager
def db(write=False):
    conn = sqlite3.connect(DATA / "lingyuan.db", timeout=4)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA foreign_keys=ON")
        conn.execute("PRAGMA busy_timeout=4000")
        conn.execute("PRAGMA cache_size=-1024")
        with conn:
            if write:
                conn.execute("BEGIN IMMEDIATE")
            yield conn
    finally:
        conn.close()


def initialize():
    DATA.mkdir(mode=0o700, parents=True, exist_ok=True)
    with db() as c:
        c.executescript((ROOT / "app/schema.sql").read_text(encoding="utf-8"))
        cols = {row[1] for row in c.execute("PRAGMA table_info(web_chat_messages)").fetchall()}
        if "action" not in cols:
            c.execute("ALTER TABLE web_chat_messages ADD COLUMN action TEXT NOT NULL DEFAULT ''")
        if "source_event_id" not in cols:
            c.execute("ALTER TABLE web_chat_messages ADD COLUMN source_event_id TEXT NOT NULL DEFAULT ''")
        c.execute("CREATE INDEX IF NOT EXISTS web_chat_by_event ON web_chat_messages(user_id, source_event_id)")


def owner_uids(cfg: dict | None = None) -> set[int]:
    src = cfg if cfg is not None else settings()
    raw = str(src.get("YUI_OWNER_UID") or "").strip()
    ids: set[int] = set()
    for part in raw.replace(";", ",").split(","):
        clean = part.strip()
        if clean.isdigit():
            ids.add(int(clean))
    return ids


def is_owner_uid(uid: int, cfg: dict | None = None) -> bool:
    return uid in owner_uids(cfg)


async def password_digest(password, stored=None):
    if stored:
        rounds, salt, _ = stored.split("$")
    else:
        rounds, salt = "600000", secrets.token_hex(16)
    async with HASH_WORKERS:
        value = await asyncio.to_thread(hashlib.pbkdf2_hmac, "sha256", password.encode(),
                                        bytes.fromhex(salt), int(rounds))
    return f"{rounds}${salt}${value.hex()}"


def token_for(uid):
    now = datetime.now(timezone.utc)
    return jwt.encode({"sub": str(uid), "iat": now, "exp": now + timedelta(days=30)},
                      SECRET, algorithm="HS256")


async def current_user(auth: HTTPAuthorizationCredentials | None = Depends(AUTH)):
    if auth:
        try:
            claims = jwt.decode(auth.credentials, SECRET, algorithms=["HS256"],
                                options={"require": ["sub", "exp", "iat"]})
            uid = int(claims["sub"])
            with db() as c:
                if c.execute("SELECT 1 FROM users WHERE id=?", (uid,)).fetchone():
                    return uid
        except (jwt.InvalidTokenError, TypeError, ValueError, OverflowError):
            pass
    raise HTTPException(401, "登录已过期，请重新登录")


async def require_owner(uid: int = Depends(current_user)) -> int:
    if not is_owner_uid(uid):
        raise HTTPException(403, "仅限主号访问中控台")
    return uid


def equal(left, right):
    return hmac.compare_digest(left.encode(), right.encode())


def local_now(offset):
    return datetime.now(timezone(timedelta(minutes=offset)))
