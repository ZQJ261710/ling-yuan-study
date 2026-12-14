"""Run against a temporary SQLite database and a real, local single-process Uvicorn."""
import asyncio
import json
import os
import secrets
import socket
import subprocess
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from uuid import uuid4

import httpx
import uvicorn
from fastapi import FastAPI, Header, HTTPException, Request, WebSocket, WebSocketDisconnect

ROOT = Path(__file__).resolve().parent
PORT = int(os.getenv("CHECK_PORT", "8000"))
URL = f"http://127.0.0.1:{PORT}/api"
PASSWORD = secrets.token_urlsafe(18)


class FakeProvider(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        assert self.path == "/v1/chat/completions"
        request = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        assert self.headers["Authorization"] == "Bearer mock"
        if request["model"] == "slow":
            time.sleep(.5)
            return
        system = request["messages"][0]["content"]
        last_user = request["messages"][-1]["content"]
        assert "零源" in system
        reply = "从第三页接着读吧。"
        if "当前背景资料" in system:
            bg_line = system.split("当前背景资料", 1)[1]
            if last_user == "早上好" and "friend-a" in bg_line:
                assert "准备物理竞赛" in bg_line
                assert "数学" not in bg_line
                assert len(request["messages"]) == 2
                reply = "早上好。\n物理竞赛复习从昨天标出的那道题开始吧。"
            elif last_user == "接着刚才说":
                assert len(request["messages"]) == 4
                assert request["messages"][1]["content"] == "早上好"
                reply = "好的，接着刚才的物理竞赛题讲。"
            elif last_user == "清空后再问":
                assert len(request["messages"]) == 2
                assert "准备物理竞赛" not in bg_line
                reply = "好的，重新开始聊。"
            else:
                reply = "收到啦，先专注眼前这一步。"
        else:
            json.loads(last_user)
        answer = json.dumps({"choices": [{"message": {"content": reply}}]}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(answer)


class MockYuiKernel:
    """In-thread HTTP + WS server simulating yui-kernel /v1/ws & /v1/chat for selfcheck."""

    def __init__(self, expected_token: str):
        self.expected_token = expected_token
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            self.port = s.getsockname()[1]
        self.url = f"http://127.0.0.1:{self.port}"
        self.registered_caps: dict[str, list[dict]] = {}
        self.ws_conns: dict[str, WebSocket] = {}
        self.reg_events: dict[str, asyncio.Event] = {}
        self.pong_events: dict[str, asyncio.Event] = {}
        self.pending_rpcs: dict[str, asyncio.Future] = {}
        self.server: uvicorn.Server | None = None
        self.thread: threading.Thread | None = None
        self.app = self._build_app()

    def _build_app(self) -> FastAPI:
        app = FastAPI()

        @app.websocket("/v1/ws")
        async def ws_endpoint(websocket: WebSocket):
            auth = websocket.headers.get("authorization", "")
            if auth != f"Bearer {self.expected_token}":
                await websocket.close(code=4401)
                return
            await websocket.accept()
            user_id = (websocket.query_params.get("user_id") or "owner").strip()
            self.ws_conns[user_id] = websocket
            self.reg_events.setdefault(user_id, asyncio.Event())
            self.pong_events.setdefault(user_id, asyncio.Event())
            await websocket.send_json(
                {
                    "type": "auth_ok",
                    "conn_id": f"mock-{user_id}",
                    "user_id": user_id,
                    "heartbeat_interval_sec": 25.0,
                }
            )
            try:
                while True:
                    msg = await websocket.receive_json()
                    mtype = msg.get("type")
                    if mtype == "register_capabilities":
                        caps = msg.get("capabilities") or []
                        assert msg.get("device_id") == "lingyuan-web"
                        assert len(caps) == 4
                        for cap in caps:
                            assert cap.get("risk") == "safe" and "risk_level" not in cap, cap
                        self.registered_caps[user_id] = caps
                        await websocket.send_json(
                            {
                                "type": "capabilities_registered",
                                "device_id": msg["device_id"],
                                "capability_count": len(caps),
                            }
                        )
                        self.reg_events[user_id].set()
                    elif mtype == "invoke_result":
                        req_id = msg.get("request_id")
                        fut = self.pending_rpcs.pop(req_id, None)
                        if fut and not fut.done():
                            fut.set_result(
                                {
                                    "ok": bool(msg.get("ok")),
                                    "result": msg.get("result") or {},
                                    "error": msg.get("error") or "",
                                }
                            )
                    elif mtype == "pong":
                        self.pong_events[user_id].set()
                    elif mtype == "ping":
                        await websocket.send_json({"type": "pong", "ts": ""})
            except WebSocketDisconnect:
                pass
            finally:
                if self.ws_conns.get(user_id) is websocket:
                    self.ws_conns.pop(user_id, None)

        @app.post("/v1/chat")
        async def chat_endpoint(request: Request, authorization: str | None = Header(default=None)):
            if authorization != f"Bearer {self.expected_token}":
                raise HTTPException(401, "invalid token")
            body = await request.json()
            user_id = body["user_id"]
            scene = body.get("context", {}).get("client_scene", "")
            assert "lingyuan-web" in scene, f"missing device hint in scene for {user_id}: {scene}"

            event = self.reg_events.setdefault(user_id, asyncio.Event())
            await asyncio.wait_for(event.wait(), timeout=3.0)
            ws = self.ws_conns[user_id]

            async def invoke(capability: str, arguments: dict) -> dict:
                req_id = uuid4().hex
                fut = asyncio.get_running_loop().create_future()
                self.pending_rpcs[req_id] = fut
                await ws.send_json(
                    {
                        "type": "device_invoke",
                        "user_id": user_id,
                        "payload": {
                            "request_id": req_id,
                            "device_id": "lingyuan-web",
                            "capability": capability,
                            "arguments": arguments,
                        },
                    }
                )
                return await asyncio.wait_for(fut, timeout=4.0)

            if user_id == "owner":
                self.pong_events[user_id].clear()
                await ws.send_json({"type": "ping", "ts": "2026-12-14T22:00:00Z"})
                await asyncio.wait_for(self.pong_events[user_id].wait(), timeout=2.0)

                r1 = await invoke(
                    "add_task",
                    {"title": "联调测试目标", "set_focus": True, "substeps": ["步骤一", "步骤二"]},
                )
                assert r1["ok"] and r1["result"]["created"] is True, r1

                r2 = await invoke("list_tasks", {"include_done": True})
                assert r2["ok"], r2
                titles_a = [t["title"] for t in r2["result"]["tasks"]]
                assert "联调测试目标" in titles_a and "B专属私有任务" not in titles_a, r2

                r3 = await invoke("add_task", {"title": "第二条待办"})
                assert r3["ok"] and r3["result"]["created"] is True, r3

                r4 = await invoke("set_focus_task", {"title": "第二条待办"})
                assert r4["ok"] and r4["result"]["task"]["priority"] == "focus", r4

                r5 = await invoke("complete_task", {"title": "联调测试目标"})
                assert r5["ok"] and r5["result"]["task"]["status"] == "done", r5

                r6 = await invoke("complete_task", {"task_id": "b-only-task"})
                assert r6["ok"] is False, f"expected cross-user rejection: {r6}"

                return {
                    "ok": True,
                    "reply": "**搞定啦**，已经更新工作台待办：\n- 联调测试目标（已完成）\n- `第二条待办`（焦点）",
                }

            if user_id == "study_2":
                lb = await invoke("list_tasks", {"include_done": True})
                assert lb["ok"], lb
                titles_b = [t["title"] for t in lb["result"]["tasks"]]
                assert "B专属私有任务" in titles_b and "第二条待办" not in titles_b, lb
                ab = await invoke("add_task", {"title": "B的新任务", "set_focus": True})
                assert ab["ok"] and ab["result"]["task"]["priority"] == "focus", ab
                return {"ok": True, "reply": "B 的待办也同步好啦。"}

            return {"ok": True, "reply": "收到。"}

        return app

    def __enter__(self):
        cfg = uvicorn.Config(self.app, host="127.0.0.1", port=self.port, log_level="warning")
        self.server = uvicorn.Server(cfg)
        self.thread = threading.Thread(target=self.server.run, daemon=True)
        self.thread.start()
        for _ in range(100):
            if getattr(self.server, "started", False):
                return self
            time.sleep(0.05)
        raise RuntimeError("MockYuiKernel did not start")

    def __exit__(self, *args):
        if self.server is not None:
            self.server.should_exit = True
        if self.thread is not None:
            self.thread.join(timeout=5)


def check(client, config):
    def call(path, body=None, token="", status=200, method=None):
        response = client.request(method or ("POST" if body is not None else "GET"), URL + path,
                                  json=body, headers={"Authorization": "Bearer " + token} if token else {})
        assert response.status_code == status, (path, response.status_code, response.text[:200])
        return response.json()

    call("/auth/me", status=401)
    def register(name, invite="friends", status=200):
        return call("/auth/register", {"username": name, "nickname": name, "password": PASSWORD,
                                      "invite_code": invite}, status=status)

    register("friend-a", "wrong", 403)
    a, b = [register(n)["access_token"] for n in ("friend-a", "friend-b")]
    register("friend-a", status=409)
    call("/auth/login", {"username": "friend-a", "password": PASSWORD})
    print("PASS invite / auth", flush=True)
    prompt = {"prompt": "早上好"}
    call("/ai/chat", prompt, status=401)
    call("/ai/chat", {"prompt": " "}, a, 422)
    call("/ai/chat", {"prompt": "x" * 2001}, a, 422)
    assert call("/ai/chat", prompt, a)["source"] == "fallback"
    for token, name in [(a, "英语阅读"), (b, "数学练习")]:
        call("/tasks", {"id": "same", "title": name}, token)
        session = {"id": "round", "task_id": "same", "duration_minutes": 25}
        assert call("/sessions", session, token)["inserted"]
        assert not call("/sessions", session, token)["inserted"]
        assert call("/tasks", token=token)[0]["pomodoro_dots"] == 1
        assert call("/sessions", token=token)["stats"]["total_minutes"] == 25
        for path, body in [("/ai/greeting?local_hour=9", None),
                           ("/ai/breakdown", {"task_id": "same", "title": name}),
                           ("/ai/session-feedback", {"session_id": "round"})]:
            result = call(path, body, token)
            assert result["source"] == "fallback"
        assert call("/ai/greeting?local_hour=9", token=token)["cached"]
        assert len(call("/tasks", token=token)[0]["substeps"]) == 3
        for _ in range(20):
            if name in call("/memory", token=token)["recent_context"]:
                break
            time.sleep(.05)
        else:
            raise AssertionError("background memory")
    assert "数学" not in str(call("/memory", token=a))
    call("/memory", {"clear": True}, a, method="PATCH")
    assert not any(call("/memory", token=a).values())
    assert "数学" in call("/memory", token=b)["recent_context"]
    call("/tasks", {"id": "private", "title": "仅 A"}, a)
    call("/tasks/private", {"status": "done"}, b, 404, "PATCH")
    call("/tasks/private", token=b, status=404, method="DELETE")
    call("/sessions", {"task_id": "private", "duration_minutes": 25}, b, 404)
    call("/ai/breakdown", {"task_id": "private", "title": "仅 A"}, b, 404)
    snap = {"tasks": [{"id": "guest", "title": "整理笔记", "pomodoro_dots": 1}],
            "sessions": [{"id": "legacy", "duration_minutes": 50, "task_id": "guest", "mode": "50-10"}]}
    for _ in range(2):
        data = call("/sync/merge", snap, a)
        assert data["stats"]["total_minutes"] == 75
        assert data["tasks"][0]["pomodoro_dots"] == 1
    assert len(call("/tasks", token=b)) == 1
    call("/auth/preferences", {"scheme": "50-10"}, a, method="PATCH")
    assert call("/sync/merge", {"today_only": True, "preferences": {}}, a)["user"]["preferences"]["scheme"] == "50-10"
    assert not call("/auth/me", token=b)["preferences"]
    print("PASS isolation / idempotent merge / fallback / memory", flush=True)
    with ThreadingHTTPServer(("127.0.0.1", 0), FakeProvider) as provider:
        threading.Thread(target=provider.serve_forever, daemon=True).start()
        config.write_text(f"LLM_API_KEY=mock\nLLM_BASE_URL=http://127.0.0.1:{provider.server_port}/v1\n"
                          "LLM_MODEL=mock\nAI_DAILY_LIMIT_PER_USER=2\n", encoding="utf-8")
        call("/memory", {"profile_summary": "准备物理竞赛"}, a, method="PATCH")
        call("/ai/chat/history", status=401)
        result = call("/ai/chat", {"prompt": "  早上好  "}, a)
        assert result["source"] == "llm" and "\n物理竞赛" in result["text"]
        assert call("/ai/chat", {"prompt": "接着刚才说"}, a)["source"] == "llm"
        hist_a = call("/ai/chat/history?limit=40", token=a)["messages"]
        assert any(m["meta_tag"] == "breakdown" for m in hist_a)
        assert [m["content"] for m in hist_a[-4:]] == [
            "早上好",
            "早上好。\n物理竞赛复习从昨天标出的那道题开始吧。",
            "接着刚才说",
            "好的，接着刚才的物理竞赛题讲。",
        ]
        hist_b_before = call("/ai/chat/history?limit=40", token=b)["messages"]
        assert not any("物理竞赛" in m["content"] or m["content"] == "早上好" for m in hist_b_before)
        assert call("/ai/greeting?local_hour=20", token=a)["source"] == "fallback"
        assert call("/ai/greeting?local_hour=13", token=b)["source"] == "llm"
        assert call("/ai/greeting?local_hour=14", token=b)["cached"]
        assert call("/ai/chat", prompt, b)["source"] == "llm"
        assert call("/ai/chat", {"prompt": "再来一句"}, b)["source"] == "fallback"
        cleared = call("/ai/chat/history", token=a, method="DELETE")
        assert cleared["deleted"] >= 5
        assert call("/ai/chat/history?limit=40", token=a)["messages"] == []
        # 清空网页展示历史不影响云端长期记忆和其他账号记录
        assert call("/memory", token=a)["profile_summary"] == "准备物理竞赛"
        assert len(call("/ai/chat/history?limit=40", token=b)["messages"]) >= 2
        call("/memory", {"clear": True}, a, method="PATCH")
        config.write_text(config.read_text(encoding="utf-8").replace("AI_DAILY_LIMIT_PER_USER=2", "AI_DAILY_LIMIT_PER_USER=4"), encoding="utf-8")
        assert call("/ai/chat", {"prompt": "清空后再问"}, a)["source"] == "llm"
        config.write_text(config.read_text(encoding="utf-8").replace("MODEL=mock", "MODEL=slow")
                          + "LLM_TIMEOUT_SECONDS=0.1\n", encoding="utf-8")
        t0 = time.monotonic()
        timed_out = call("/ai/chat", prompt, a)
        elapsed = time.monotonic() - t0
        assert timed_out["source"] == "fallback" and elapsed < 2.0, (timed_out, elapsed)
        provider.shutdown()
    print("PASS chat auth / memory / history / shared quota / hot reload / timeout", flush=True)

    # 验证 yui-kernel WS 设备注册、反向 RPC 无死锁回传、心跳及多用户隔离
    call("/tasks", {"id": "b-only-task", "title": "B专属私有任务"}, b)
    with MockYuiKernel("mock-yui-token") as yui_mock:
        config.write_text(
            f"YUI_CORE_URL={yui_mock.url}\n"
            "YUI_CORE_TOKEN=mock-yui-token\n"
            "YUI_OWNER_UID=1\n"
            "AI_DAILY_LIMIT_PER_USER=20\n"
            "LLM_API_KEY=\n",
            encoding="utf-8",
        )
        res_a = call("/ai/chat", {"prompt": "帮我加一条联调测试目标并切换焦点"}, a)
        assert res_a["source"] == "llm"
        assert res_a["tasks_changed"] is True, res_a
        assert any("联调测试目标" in act for act in res_a["task_actions"]), res_a
        assert any("第二条待办" in act for act in res_a["task_actions"]), res_a
        tasks_a = call("/tasks", token=a)
        by_title_a = {t["title"]: t for t in tasks_a}
        assert by_title_a["联调测试目标"]["status"] == "done"
        assert by_title_a["第二条待办"]["priority"] == "focus"
        hist_a_ws = call("/ai/chat/history?limit=10", token=a)["messages"]
        assert hist_a_ws[-1]["meta_tag"] == "task_updated", hist_a_ws[-1]

        res_b = call("/ai/chat", {"prompt": "查看我的待办并加一条 B 的任务"}, b)
        assert res_b["source"] == "llm" and res_b["tasks_changed"] is True, res_b
        tasks_b = call("/tasks", token=b)
        by_title_b = {t["title"]: t for t in tasks_b}
        assert "B的新任务" in by_title_b and "第二条待办" not in by_title_b
        assert {c["name"] for c in yui_mock.registered_caps.get("owner", [])} == {
            "list_tasks",
            "add_task",
            "complete_task",
            "set_focus_task",
        }
        assert {c["name"] for c in yui_mock.registered_caps.get("study_2", [])} == {
            "list_tasks",
            "add_task",
            "complete_task",
            "set_focus_task",
        }
    print("PASS yui-kernel WS bridge / RPC / isolation / tasks_changed", flush=True)


if __name__ == "__main__":
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", PORT))
    with tempfile.TemporaryDirectory(dir=ROOT) as folder, httpx.Client(timeout=30, trust_env=False) as client:
        config = Path(folder) / ".env"
        config.write_text("INVITE_CODE=friends\nLLM_API_KEY=\n", encoding="utf-8")
        env = {k: v for k, v in os.environ.items() if not k.startswith(("LLM_", "AI_DAILY", "INVITE_CODE", "JWT_SECRET", "YUI_"))}
        env.update(LINGYUAN_DATA_DIR=folder, LINGYUAN_ENV=str(config))
        proc = subprocess.Popen([sys.executable, "-m", "uvicorn", "app.main:app", "--port", str(PORT),
                                "--no-access-log"], cwd=ROOT, env=env)
        try:
            for _ in range(600):
                if proc.poll() is not None:
                    raise RuntimeError("API did not start")
                try:
                    if client.get(URL + "/health").is_success:
                        break
                except httpx.ConnectError:
                    pass
                time.sleep(.1)
            else:
                raise RuntimeError("startup timeout")
            check(client, config)
        finally:
            proc.terminate()
            proc.wait(timeout=15)
