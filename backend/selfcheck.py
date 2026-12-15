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
        self.ws_topics: dict[str, list[str]] = {}
        self.reg_events: dict[str, asyncio.Event] = {}
        self.pong_events: dict[str, asyncio.Event] = {}
        self.pending_rpcs: dict[str, asyncio.Future] = {}
        self.personas = {
            "persona_e6ed39b6": {
                "id": "persona_e6ed39b6",
                "name": "零源",
                "description": "Default persona",
                "system_prompt": "Original system prompt",
                "life_profile": "住在书房",
                "existence_mode": "digital_ai",
            }
        }
        self.memories = [
            {
                "id": 101,
                "content": "喜欢下雨天听细雨写代码",
                "category": "preference",
                "category_label": "偏好习惯",
                "keywords": "细雨,代码",
                "keywords_list": ["细雨", "代码"],
                "importance": 0.8,
                "status": "pinned",
                "vitality": 0.96,
            }
        ]
        self.next_mem_id = 102
        self.server: uvicorn.Server | None = None
        self.thread: threading.Thread | None = None
        self.app = self._build_app()

    def _build_app(self) -> FastAPI:
        app = FastAPI()

        @app.get("/health")
        async def mock_health():
            return {
                "ok": True,
                "service": "yui-core-v2",
                "version": "2.0.0-alpha",
                "ready": True,
                "timezone": "Europe/Madrid",
                "online_ws": len(self.ws_conns),
                "plugins_loaded": ["weather", "web_search", "market"],
                "plugins_failed": {},
                "pending_tasks": 0,
            }

        @app.get("/v1/state")
        async def mock_state(user_id: str = "owner", authorization: str | None = Header(default=None)):
            if authorization != f"Bearer {self.expected_token}":
                raise HTTPException(401, "invalid token")
            return {
                "ok": True,
                "user_id": user_id,
                "persona": self.personas["persona_e6ed39b6"],
                "emotion": {
                    "energy": 84.5,
                    "mood_score": 62.0,
                    "affection": 78.0,
                    "loneliness": 12.0,
                    "annoyance": 4.0,
                    "energy_label": "充沛",
                    "emotion_label": "愉悦",
                    "last_reason": "配合得很好",
                },
                "habitat": {
                    "room_name": "暖阳书房",
                    "atmosphere": "sunlit",
                    "sensation_line": "桌角暖光正正好。",
                    "online_ws_devices": len(self.ws_conns),
                },
                "plugins": {"loaded": ["weather", "web_search", "market"], "failed": {}, "skipped": []},
            }

        @app.get("/v1/usage")
        async def mock_usage(scope: str = "day", user_id: str | None = None, authorization: str | None = Header(default=None)):
            if authorization != f"Bearer {self.expected_token}":
                raise HTTPException(401, "invalid token")
            return {
                "ok": True,
                "usage": {
                    "scope": scope,
                    "requests": 6,
                    "prompt_tokens": 12000,
                    "completion_tokens": 1400,
                    "cached_tokens": 9000,
                    "total_tokens": 13400,
                    "cache_hit_rate": 0.75,
                    "estimated_cost_cny": 0.042,
                    "estimated_cost_usd": 0.0058,
                    "currency": "CNY",
                    "monthly_budget": 50.0,
                    "budget_percent": 0.08,
                    "background_circuit_breaker": {
                        "date": "2026-12-14",
                        "daily_limit": 40,
                        "used_today": 3,
                        "remaining": 37,
                        "tripped": False,
                    },
                },
            }

        @app.get("/v1/personas")
        async def mock_list_personas(authorization: str | None = Header(default=None)):
            if authorization != f"Bearer {self.expected_token}":
                raise HTTPException(401, "invalid token")
            return {"ok": True, "personas": list(self.personas.values())}

        @app.patch("/v1/personas/{persona_id}")
        async def mock_patch_persona(persona_id: str, request: Request, authorization: str | None = Header(default=None)):
            if authorization != f"Bearer {self.expected_token}":
                raise HTTPException(401, "invalid token")
            if persona_id not in self.personas:
                raise HTTPException(404, "not found")
            patch = await request.json()
            self.personas[persona_id].update(patch)
            return {"ok": True, "persona": self.personas[persona_id]}

        @app.get("/v1/memory")
        async def mock_list_memory(user_id: str = "owner", authorization: str | None = Header(default=None)):
            if authorization != f"Bearer {self.expected_token}":
                raise HTTPException(401, "invalid token")
            return {"ok": True, "user_id": user_id, "memories": self.memories}

        @app.post("/v1/memory")
        async def mock_create_memory(request: Request, authorization: str | None = Header(default=None)):
            if authorization != f"Bearer {self.expected_token}":
                raise HTTPException(401, "invalid token")
            body = await request.json()
            item = {
                "id": self.next_mem_id,
                "content": body["content"],
                "category": body.get("category", "fact"),
                "category_label": "个人事实",
                "keywords": body.get("keywords", ""),
                "keywords_list": [],
                "importance": body.get("importance", 0.7),
                "status": body.get("status", "active"),
                "vitality": 1.0,
            }
            self.next_mem_id += 1
            self.memories.append(item)
            return {"ok": True, "memory": item}

        @app.patch("/v1/memory/{memory_id}")
        async def mock_patch_memory(memory_id: int, request: Request, authorization: str | None = Header(default=None)):
            if authorization != f"Bearer {self.expected_token}":
                raise HTTPException(401, "invalid token")
            patch = await request.json()
            for item in self.memories:
                if item["id"] == memory_id:
                    for k in ("content", "category", "keywords", "importance", "status"):
                        if k in patch:
                            item[k] = patch[k]
                    return {"ok": True, "memory": item}
            raise HTTPException(404, "not found")

        @app.delete("/v1/memory/{memory_id}")
        async def mock_delete_memory(memory_id: int, user_id: str = "owner", authorization: str | None = Header(default=None)):
            if authorization != f"Bearer {self.expected_token}":
                raise HTTPException(401, "invalid token")
            before = len(self.memories)
            self.memories = [m for m in self.memories if m["id"] != memory_id]
            if len(self.memories) == before:
                raise HTTPException(404, "not found")
            return {"ok": True, "deleted": True, "memory_id": memory_id}

        @app.websocket("/v1/ws")
        async def ws_endpoint(websocket: WebSocket):
            auth = websocket.headers.get("authorization", "")
            if auth != f"Bearer {self.expected_token}":
                await websocket.close(code=4401)
                return
            await websocket.accept()
            user_id = (websocket.query_params.get("user_id") or "owner").strip()
            raw_topics = (websocket.query_params.get("topics") or "").strip()
            self.ws_topics[user_id] = [t.strip() for t in raw_topics.split(",") if t.strip()]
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
                        assert len(caps) == 6, len(caps)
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
                assert r2["result"].get("current_focus_task_id") is not None, r2
                titles_a = [t["title"] for t in r2["result"]["tasks"]]
                assert "联调测试目标" in titles_a and "B专属私有任务" not in titles_a, r2
                assert any(t["title"] == "联调测试目标" and t["is_focus"] is True for t in r2["result"]["tasks"]), r2

                r3 = await invoke("add_task", {"title": "第二条待办"})
                assert r3["ok"] and r3["result"]["created"] is True, r3

                r4 = await invoke("set_focus_task", {"title": "第二条待办"})
                assert r4["ok"] and r4["result"]["task"]["priority"] == "focus", r4

                r5 = await invoke("complete_task", {"title": "联调测试目标"})
                assert r5["ok"] and r5["result"]["task"]["status"] == "done", r5

                r6 = await invoke("complete_task", {"task_id": "b-only-task"})
                assert r6["ok"] is False, f"expected cross-user rejection: {r6}"

                # 验证多条模糊匹配反问保护：不误改数据库
                amb1 = await invoke("complete_task", {"title": "高数练习"})
                assert amb1["ok"] is False and amb1["result"].get("ambiguous") is True, amb1
                assert len(amb1["result"].get("candidates") or []) == 2, amb1
                amb2 = await invoke("set_focus_task", {"title": "高数练习"})
                assert amb2["ok"] is False and amb2["result"].get("ambiguous") is True, amb2

                # 验证网页操控指令缓冲：番茄钟 + 光影/白噪音
                c1 = await invoke("set_atmosphere", {"theme": "lamp", "ambient": "rain"})
                assert c1["ok"], c1
                c2 = await invoke("control_pomodoro", {"action": "switch_scheme", "scheme": "50/10"})
                assert c2["ok"], c2
                c3 = await invoke("control_pomodoro", {"action": "start"})
                assert c3["ok"], c3

                return {
                    "ok": True,
                    "action": "happy",
                    "emotion": {
                        "emotion_label": "愉悦",
                        "energy_label": "充沛",
                        "energy": 84.5,
                        "mood_score": 62.0,
                    },
                    "reply": "**搞定啦**，已经更新工作台待办并切好台灯和番茄钟：\n- 联调测试目标（已完成）\n- `第二条待办`（焦点）",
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

        @app.post("/mock/push")
        async def push_endpoint(request: Request):
            body = await request.json()
            user_id = str(body.get("user_id") or "owner").strip()
            ws = self.ws_conns.get(user_id)
            if ws is None:
                raise HTTPException(404, f"ws offline for {user_id}")
            await ws.send_json(body["frame"])
            return {"ok": True}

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

    # 验证 yui-kernel WS 设备注册、反向 RPC 无死锁回传、模糊匹配保护、情绪透传与主号中控台代理
    call("/tasks", {"id": "b-only-task", "title": "B专属私有任务"}, b)
    call("/tasks", {"id": "amb-1", "title": "高数练习一"}, a)
    call("/tasks", {"id": "amb-2", "title": "高数练习二"}, a)
    with MockYuiKernel("mock-yui-token") as yui_mock:
        config.write_text(
            f"YUI_CORE_URL={yui_mock.url}\n"
            "YUI_CORE_TOKEN=mock-yui-token\n"
            "YUI_OWNER_UID=1\n"
            "AI_DAILY_LIMIT_PER_USER=20\n"
            "LLM_API_KEY=\n",
            encoding="utf-8",
        )
        assert call("/auth/me", token=a)["is_owner"] is True
        assert call("/auth/me", token=b)["is_owner"] is False

        # 主号中控台代理鉴权校验
        call("/owner/kernel/overview", status=401)
        call("/owner/kernel/overview", token=b, status=403)
        call("/owner/kernel/personas", token=b, status=403)
        call("/owner/kernel/memory", token=b, status=403)

        ov = call("/owner/kernel/overview", token=a)
        assert ov["health"]["service"] == "yui-core-v2" and ov["usage_day"]["cache_hit_rate"] == 0.75, ov
        personas = call("/owner/kernel/personas", token=a)["personas"]
        assert personas[0]["id"] == "persona_e6ed39b6"
        patched_p = call(
            "/owner/kernel/personas/persona_e6ed39b6",
            {"system_prompt": "Updated prompt", "existence_mode": "human_companion"},
            a,
            method="PATCH",
        )["persona"]
        assert patched_p["system_prompt"] == "Updated prompt" and patched_p["existence_mode"] == "human_companion"

        mems_before = call("/owner/kernel/memory", token=a)["memories"]
        assert len(mems_before) == 1
        created_mem = call(
            "/owner/kernel/memory",
            {"content": "晚上十点半之后尽量不喝冰饮料", "category": "preference", "status": "pinned"},
            a,
        )["memory"]
        call(f"/owner/kernel/memory/{created_mem['id']}", {"content": "十点半后喝温水"}, a, method="PATCH")
        call(f"/owner/kernel/memory/{created_mem['id']}", token=a, method="DELETE")

        res_a = call("/ai/chat", {"prompt": "帮我加一条联调测试目标、切台灯开细雨声并开始番茄钟"}, a)
        assert res_a["source"] == "llm"
        assert res_a["action"] == "happy" and res_a["emotion"]["emotion_label"] == "愉悦", res_a
        assert res_a["tasks_changed"] is True, res_a
        assert any("联调测试目标" in act for act in res_a["task_actions"]), res_a
        assert any("第二条待办" in act for act in res_a["task_actions"]), res_a
        assert len(res_a["client_commands"]) == 3, res_a
        assert any(cmd["type"] == "set_atmosphere" and cmd["theme"] == "lamp" for cmd in res_a["client_commands"])
        assert any(cmd["type"] == "control_pomodoro" and cmd["action"] == "start" for cmd in res_a["client_commands"])
        assert "切换光影：台灯" in res_a["ui_actions"] and "已开始本轮专注" in res_a["ui_actions"], res_a

        tasks_a = call("/tasks", token=a)
        by_title_a = {t["title"]: t for t in tasks_a}
        assert by_title_a["联调测试目标"]["status"] == "done"
        assert by_title_a["第二条待办"]["priority"] == "focus"
        # 确认模糊匹配反问保护未误改高数练习一 / 二
        assert by_title_a["高数练习一"]["status"] == "todo"
        assert by_title_a["高数练习二"]["status"] == "todo"

        hist_a_ws = call("/ai/chat/history?limit=10", token=a)["messages"]
        assert hist_a_ws[-1]["meta_tag"] == "task_updated" and hist_a_ws[-1]["action"] == "happy", hist_a_ws[-1]
        assert isinstance(res_a.get("user_message_id"), int) and isinstance(res_a.get("assistant_message_id"), int), res_a
        assert hist_a_ws[-1]["id"] == res_a["assistant_message_id"], (hist_a_ws[-1], res_a)

        assert yui_mock.ws_topics.get("owner") == [
            "device_invoke",
            "proactive_message",
            "reminder_fired",
            "sleep_mutter",
        ], yui_mock.ws_topics

        last_id_before_push = hist_a_ws[-1]["id"]
        with httpx.Client(timeout=5, trust_env=False) as mcli:
            for frame in [
                {
                    "type": "proactive_message",
                    "event_id": "ev-pro-1",
                    "user_id": "owner",
                    "payload": {
                        "reply": "爸爸，写完这段先休息五分钟吧？",
                        "action": "happy",
                        "message_id": 501,
                    },
                },
                {
                    "type": "proactive_message",
                    "event_id": "ev-pro-1",
                    "user_id": "owner",
                    "payload": {
                        "reply": "爸爸，写完这段先休息五分钟吧？",
                        "action": "happy",
                        "message_id": 501,
                    },
                },
                {
                    "type": "proactive_message",
                    "event_id": "ev-pro-1-new",
                    "user_id": "owner",
                    "payload": {
                        "reply": "爸爸，写完这段先休息五分钟吧？",
                        "action": "happy",
                        "message_id": 502,
                    },
                },
                {
                    "type": "reminder_fired",
                    "event_id": "ev-rem-1",
                    "user_id": "owner",
                    "payload": {
                        "reply": "到点啦，记得起来倒杯温水。",
                        "action": "surprised",
                        "message_id": 503,
                    },
                },
                {
                    "type": "sleep_mutter",
                    "event_id": "ev-mut-1",
                    "user_id": "owner",
                    "payload": {
                        "reply": "嗯……垂耳兔先抱着睡……",
                        "action": "sleep",
                    },
                },
            ]:
                pr = mcli.post(f"{yui_mock.url}/mock/push", json={"user_id": "owner", "frame": frame})
                assert pr.status_code == 200, pr.text

        pushed_rows = []
        for _ in range(40):
            pushed_rows = call(f"/ai/chat/history?after_id={last_id_before_push}", token=a)["messages"]
            if len(pushed_rows) >= 3:
                break
            time.sleep(0.05)

        assert len(pushed_rows) == 3, f"expected 3 deduplicated pushes, got {pushed_rows}"
        assert [r["id"] for r in pushed_rows] == sorted(r["id"] for r in pushed_rows)
        assert [r["meta_tag"] for r in pushed_rows] == ["proactive", "reminder", "mutter"], pushed_rows
        assert [r["action"] for r in pushed_rows] == ["happy", "surprised", "sleep"], pushed_rows
        assert call(f"/ai/chat/history?after_id={pushed_rows[-1]['id']}", token=a)["messages"] == []

        res_b = call("/ai/chat", {"prompt": "查看我的待办并加一条 B 的任务"}, b)
        assert res_b["source"] == "llm" and res_b["tasks_changed"] is True, res_b
        hist_b_all = call("/ai/chat/history?limit=40", token=b)["messages"]
        assert not any(m["meta_tag"] in {"proactive", "reminder", "mutter"} for m in hist_b_all), hist_b_all
        tasks_b = call("/tasks", token=b)
        by_title_b = {t["title"]: t for t in tasks_b}
        assert "B的新任务" in by_title_b and "第二条待办" not in by_title_b
        expected_caps = {
            "list_tasks",
            "add_task",
            "complete_task",
            "set_focus_task",
            "control_pomodoro",
            "set_atmosphere",
        }
        assert {c["name"] for c in yui_mock.registered_caps.get("owner", [])} == expected_caps
        assert {c["name"] for c in yui_mock.registered_caps.get("study_2", [])} == expected_caps
    print("PASS yui-kernel WS bridge / commands / ambiguous guard / owner console / emotion", flush=True)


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
