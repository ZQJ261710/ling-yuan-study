"""Run against a temporary SQLite database and a real, local single-process Uvicorn."""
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

import httpx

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
