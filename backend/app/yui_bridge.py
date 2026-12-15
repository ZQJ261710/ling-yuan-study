"""WebSocket device capability bridge connecting lingyuan-backend to yui-kernel /v1/ws."""

from __future__ import annotations

import asyncio
import contextlib
import json
import logging
from collections import deque
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlencode
from uuid import uuid4

import websockets
from pydantic import ValidationError

from .core import db, is_owner_uid, owner_uids, settings
from .store import Changes, Task, create_task, find_task, task_dict, update_task

_LOGGER = logging.getLogger(__name__)

DEVICE_ID = "lingyuan-web"
DEVICE_NAME = "零源学习工作台"
DEVICE_TYPE = "web_study_workbench"
PLATFORM = "web"

WS_TOPICS = ("device_invoke", "proactive_message", "reminder_fired", "sleep_mutter")
PUSH_EVENT_META = {
    "proactive_message": "proactive",
    "reminder_fired": "reminder",
    "sleep_mutter": "mutter",
}
_VALID_ACTIONS = frozenset(
    {
        "neutral",
        "happy",
        "angry",
        "tsundere",
        "sleepy",
        "shy",
        "sad",
        "surprised",
        "thinking",
        "sleep",
    }
)

CAPABILITIES: list[dict[str, Any]] = [
    {
        "name": "list_tasks",
        "description": (
            "【yuankong.eu 学习工作台与番茄钟专属能力】查看当前用户在网页工作台中的未完成与近期已完成待办清单，"
            "并明确标出当前番茄钟绑定的焦点任务。"
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "include_done": {
                    "type": "boolean",
                    "description": "是否包含近期已完成的任务，默认 true",
                    "default": True,
                },
                "limit": {
                    "type": "integer",
                    "description": "返回条数上限（1~50），默认 20",
                    "default": 20,
                },
            },
            "required": [],
        },
        "risk": "safe",
    },
    {
        "name": "add_task",
        "description": (
            "【yuankong.eu 学习工作台与番茄钟专属能力】在网页工作台新增一条待办任务（可选顺手设为当前番茄钟焦点或附带子步骤）。"
            "注意：仅用于网页待办；若用户意图更像定时闹钟或其他外部设备且拿不准，请先反问确认，不要强行写入。"
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "title": {
                    "type": "string",
                    "description": "待办任务标题（1~1000字）",
                },
                "set_focus": {
                    "type": "boolean",
                    "description": "为 true 时将新任务设为当前番茄钟绑定焦点任务",
                    "default": False,
                },
                "substeps": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "可选，最多 3 个具体执行子步骤",
                },
            },
            "required": ["title"],
        },
        "risk": "safe",
    },
    {
        "name": "complete_task",
        "description": (
            "【yuankong.eu 学习工作台与番茄钟专属能力】将网页工作台中的指定未完成待办标记为已完成。"
            "若命中多条相似待办将返回候选列表而不擅自猜测，此时请先向用户确认具体是哪一条。"
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "task_id": {
                    "type": "string",
                    "description": "待办任务 ID（可选，优先精确匹配）",
                },
                "title": {
                    "type": "string",
                    "description": "待办任务标题或关键词（可选）",
                },
            },
            "required": [],
        },
        "risk": "safe",
    },
    {
        "name": "set_focus_task",
        "description": (
            "【yuankong.eu 学习工作台与番茄钟专属能力】将某条未完成待办设为首屏番茄钟绑定的焦点任务。"
            "若命中多条相似待办请根据返回的 candidates 向用户反问确认。"
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "task_id": {
                    "type": "string",
                    "description": "待办任务 ID（可选）",
                },
                "title": {
                    "type": "string",
                    "description": "待办任务标题或关键词（可选）",
                },
            },
            "required": [],
        },
        "risk": "safe",
    },
    {
        "name": "control_pomodoro",
        "description": (
            "【yuankong.eu 学习工作台与番茄钟专属能力】直接操控当前网页内的番茄钟计时器（开始、暂停、重置、切入休息、切档或开关沉浸伴学）。"
            "仅控制网页内计时器；若用户看起来是想设系统闹钟或外部提醒且不确定，请先反问确认。"
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "action": {
                    "type": "string",
                    "enum": ["start", "pause", "reset", "start_break", "switch_scheme", "toggle_immersive"],
                    "description": "操作类型：start 开始 / pause 暂停 / reset 重置 / start_break 切入休息 / switch_scheme 切换方案 / toggle_immersive 进出沉浸伴学",
                },
                "scheme": {
                    "type": "string",
                    "enum": ["25/5", "50/10"],
                    "description": "当 action=switch_scheme 时指定方案：25/5 或 50/10",
                },
                "enabled": {
                    "type": "boolean",
                    "description": "当 action=toggle_immersive 时指定是否开启沉浸伴学（默认 true）",
                },
            },
            "required": ["action"],
        },
        "risk": "safe",
    },
    {
        "name": "set_atmosphere",
        "description": (
            "【yuankong.eu 学习工作台与番茄钟专属能力】调节当前网页书房的光影主题（午后/余晖/台灯）与环境白噪音（静音/细雨/微风）。"
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "theme": {
                    "type": "string",
                    "enum": ["afternoon", "dusk", "lamp"],
                    "description": "可选光影主题：afternoon 午后 / dusk 余晖 / lamp 台灯",
                },
                "ambient": {
                    "type": "string",
                    "enum": ["mute", "rain", "wind"],
                    "description": "可选白噪音：mute 静音 / rain 细雨 / wind 微风",
                },
            },
            "required": [],
        },
        "risk": "safe",
    },
]

_POMODORO_ACTIONS = {"start", "pause", "reset", "start_break", "switch_scheme", "toggle_immersive"}
_THEME_ALIASES = {
    "afternoon": "afternoon",
    "day": "afternoon",
    "午后": "afternoon",
    "dusk": "dusk",
    "余晖": "dusk",
    "lamp": "lamp",
    "night": "lamp",
    "台灯": "lamp",
}
_THEME_LABELS = {"afternoon": "午后", "dusk": "余晖", "lamp": "台灯"}
_AMBIENT_ALIASES = {
    "mute": "mute",
    "静音": "mute",
    "rain": "rain",
    "细雨": "rain",
    "wind": "wind",
    "breeze": "wind",
    "微风": "wind",
}
_AMBIENT_LABELS = {"mute": "环境音静音", "rain": "开启细雨白噪音", "wind": "开启微风白噪音"}


@dataclass
class TurnBuffer:
    task_actions: list[str] = field(default_factory=list)
    client_commands: list[dict[str, Any]] = field(default_factory=list)
    ui_actions: list[str] = field(default_factory=list)


def resolve_yui_identity(uid: int, cfg: dict[str, Any] | None = None) -> tuple[str, bool]:
    if is_owner_uid(uid, cfg):
        return "owner", True
    return f"study_{uid}", False


def _build_ws_url(base_url: str, yui_user_id: str) -> str:
    clean = base_url.strip().rstrip("/")
    if clean.startswith("https://"):
        ws_base = "wss://" + clean[len("https://") :]
    elif clean.startswith("http://"):
        ws_base = "ws://" + clean[len("http://") :]
    elif clean.startswith(("ws://", "wss://")):
        ws_base = clean
    else:
        ws_base = "ws://" + clean
    query = urlencode(
        {
            "user_id": yui_user_id,
            "channel": "lingyuan_study",
            "device_id": DEVICE_ID,
            "topics": ",".join(WS_TOPICS),
        }
    )
    return f"{ws_base}/v1/ws?{query}"


def _serialize_task(row_or_dict: Any, *, focus_task_id: str | None = None) -> dict[str, Any]:
    data = dict(row_or_dict)
    if "substeps_json" in data:
        data["substeps"] = json.loads(data.pop("substeps_json") or "[]")
    tid = str(data["id"])
    return {
        "id": tid,
        "title": str(data["title"]),
        "status": str(data["status"]),
        "priority": str(data.get("priority") or "normal"),
        "is_focus": bool(focus_task_id and tid == focus_task_id and str(data["status"]) == "todo"),
        "pomodoro_dots": int(data.get("pomodoro_dots") or 0),
        "substeps": list(data.get("substeps") or []),
    }


def _match_todo_task(
    todo_rows: list[dict[str, Any]], task_id: str, title: str
) -> tuple[dict[str, Any] | None, str, list[dict[str, str]], bool]:
    if task_id:
        for row in todo_rows:
            if row["id"] == task_id:
                return row, "", [], False
        return None, f"未在未完成待办中找到 id={task_id} 的任务", [], False

    query = title.casefold()
    exact = [row for row in todo_rows if row["title"].strip().casefold() == query]
    if len(exact) == 1:
        return exact[0], "", [], False
    if len(exact) > 1:
        candidates = [{"id": r["id"], "title": r["title"]} for r in exact[:8]]
        return None, "匹配到多条待办，请向用户确认具体是哪一条", candidates, True

    partial = [
        row
        for row in todo_rows
        if query in row["title"].strip().casefold()
        or row["title"].strip().casefold() in query
    ]
    if len(partial) == 1:
        return partial[0], "", [], False
    if len(partial) > 1:
        candidates = [{"id": r["id"], "title": r["title"]} for r in partial[:8]]
        return None, "匹配到多条待办，请向用户确认具体是哪一条", candidates, True
    return None, f"未找到标题匹配「{title}」的未完成待办", [], False


def _demote_other_focus(c: Any, uid: int, keep_id: str = "") -> None:
    if keep_id:
        c.execute(
            """UPDATE tasks SET priority='normal', updated_at=CURRENT_TIMESTAMP
               WHERE user_id=? AND deleted=0 AND status='todo' AND priority='focus' AND id!=?""",
            (uid, keep_id),
        )
    else:
        c.execute(
            """UPDATE tasks SET priority='normal', updated_at=CURRENT_TIMESTAMP
               WHERE user_id=? AND deleted=0 AND status='todo' AND priority='focus'""",
            (uid,),
        )


def _exec_list_tasks(uid: int, args: dict[str, Any]) -> tuple[dict[str, Any], str]:
    include_done = bool(args.get("include_done", True))
    raw_limit = args.get("limit", 20)
    try:
        limit = max(1, min(50, int(raw_limit)))
    except (TypeError, ValueError):
        limit = 20

    with db() as c:
        todo_rows = c.execute(
            """SELECT id, title, status, priority, pomodoro_dots, substeps_json
               FROM tasks
               WHERE user_id=? AND deleted=0 AND status='todo'
               ORDER BY priority='focus' DESC, rowid DESC""",
            (uid,),
        ).fetchall()
        done_rows = c.execute(
            """SELECT id, title, status, priority, pomodoro_dots, substeps_json
               FROM tasks
               WHERE user_id=? AND deleted=0 AND status='done'
               ORDER BY updated_at DESC, rowid DESC""",
            (uid,),
        ).fetchall()

    focus_row = next((r for r in todo_rows if str(r["priority"]) == "focus"), None)
    if focus_row is None and todo_rows:
        focus_row = todo_rows[0]
    focus_id = str(focus_row["id"]) if focus_row is not None else None
    focus_title = str(focus_row["title"]) if focus_row is not None else None

    todos = [_serialize_task(r, focus_task_id=focus_id) for r in todo_rows]
    dones = [_serialize_task(r) for r in done_rows] if include_done else []
    combined = (todos + dones)[:limit]
    return {
        "current_focus_task_id": focus_id,
        "current_focus_title": focus_title,
        "tasks": combined,
        "todo_count": len(todo_rows),
        "done_count": len(done_rows),
    }, ""


def _exec_add_task(uid: int, args: dict[str, Any]) -> tuple[dict[str, Any], str]:
    raw_title = str(args.get("title") or "").strip()
    if not raw_title:
        raise ValueError("title 不能为空")
    set_focus = bool(args.get("set_focus", False))

    raw_substeps = args.get("substeps")
    clean_substeps: list[str] = []
    if raw_substeps is not None:
        if not isinstance(raw_substeps, list):
            raise ValueError("substeps 必须是字符串数组")
        for item in raw_substeps[:3]:
            s = str(item or "").strip()
            if s:
                clean_substeps.append(s[:160])

    try:
        task_model = Task(
            id=uuid4().hex,
            title=raw_title,
            priority="focus" if set_focus else "normal",
            status="todo",
            pomodoro_dots=0,
            substeps=clean_substeps,
        )
    except ValidationError as exc:
        raise ValueError("任务标题或子步骤格式不合法") from exc

    with db(True) as c:
        existing_rows = c.execute(
            """SELECT id, title, status, priority, pomodoro_dots, substeps_json
               FROM tasks
               WHERE user_id=? AND deleted=0 AND status='todo'
               ORDER BY rowid DESC""",
            (uid,),
        ).fetchall()
        for row in existing_rows:
            if row["title"].strip().casefold() == task_model.title.casefold():
                existing = _serialize_task(row, focus_task_id=row["id"] if row["priority"] == "focus" else None)
                if set_focus:
                    _demote_other_focus(c, uid, existing["id"])
                    substeps_patch = (
                        clean_substeps
                        if clean_substeps and not existing["substeps"]
                        else None
                    )
                    update_task(
                        c,
                        uid,
                        existing["id"],
                        Changes(priority="focus", substeps=substeps_patch),
                    )
                    updated = find_task(c, uid, existing["id"])
                    return {
                        "created": False,
                        "already_exists": True,
                        "focus_updated": True,
                        "task": _serialize_task(updated, focus_task_id=updated["id"]),
                    }, f"设为焦点待办：{updated['title']}"
                return {
                    "created": False,
                    "already_exists": True,
                    "focus_updated": False,
                    "task": existing,
                }, ""

        if set_focus:
            _demote_other_focus(c, uid)
        create_task(c, uid, task_model)
        created = find_task(c, uid, task_model.id)

    action = (
        f"新增并绑定焦点：{created['title']}"
        if set_focus
        else f"新增待办：{created['title']}"
    )
    return {
        "created": True,
        "already_exists": False,
        "task": _serialize_task(created, focus_task_id=created["id"] if set_focus else None),
    }, action


def _exec_complete_task(uid: int, args: dict[str, Any]) -> tuple[dict[str, Any], str]:
    task_id = str(args.get("task_id") or "").strip()
    title = str(args.get("title") or "").strip()
    if not task_id and not title:
        raise ValueError("请提供 task_id 或 title")

    with db(True) as c:
        all_rows = [
            _serialize_task(r)
            for r in c.execute(
                """SELECT id, title, status, priority, pomodoro_dots, substeps_json
                   FROM tasks
                   WHERE user_id=? AND deleted=0
                   ORDER BY priority='focus' DESC, rowid DESC""",
                (uid,),
            ).fetchall()
        ]
        todo_rows = [r for r in all_rows if r["status"] == "todo"]
        matched, err_msg, candidates, ambiguous = _match_todo_task(todo_rows, task_id, title)
        if matched is None:
            if ambiguous:
                return {
                    "_rpc_ok": False,
                    "_rpc_error": err_msg,
                    "ambiguous": True,
                    "candidates": candidates,
                    "message": err_msg,
                }, ""
            done_match = next(
                (
                    r
                    for r in all_rows
                    if r["status"] == "done"
                    and (
                        (task_id and r["id"] == task_id)
                        or (title and r["title"].strip().casefold() == title.casefold())
                    )
                ),
                None,
            )
            if done_match is not None:
                return {"already_done": True, "task": done_match}, ""
            return {
                "_rpc_ok": False,
                "_rpc_error": err_msg,
                "ambiguous": False,
                "candidates": [],
                "todo_tasks": [{"id": r["id"], "title": r["title"]} for r in todo_rows[:10]],
            }, ""

        update_task(c, uid, matched["id"], Changes(status="done", priority="normal"))
        updated = task_dict(
            c.execute(
                "SELECT * FROM tasks WHERE user_id=? AND id=? AND deleted=0",
                (uid, matched["id"]),
            ).fetchone()
        )
    return {"completed": True, "task": _serialize_task(updated)}, f"完成待办：{updated['title']}"


def _exec_set_focus_task(uid: int, args: dict[str, Any]) -> tuple[dict[str, Any], str]:
    task_id = str(args.get("task_id") or "").strip()
    title = str(args.get("title") or "").strip()
    if not task_id and not title:
        raise ValueError("请提供 task_id 或 title")

    with db(True) as c:
        all_rows = [
            _serialize_task(r)
            for r in c.execute(
                """SELECT id, title, status, priority, pomodoro_dots, substeps_json
                   FROM tasks
                   WHERE user_id=? AND deleted=0
                   ORDER BY priority='focus' DESC, rowid DESC""",
                (uid,),
            ).fetchall()
        ]
        todo_rows = [r for r in all_rows if r["status"] == "todo"]
        matched, err_msg, candidates, ambiguous = _match_todo_task(todo_rows, task_id, title)
        if matched is None:
            return {
                "_rpc_ok": False,
                "_rpc_error": err_msg,
                "ambiguous": ambiguous,
                "candidates": candidates,
                "message": err_msg,
                "todo_tasks": [] if ambiguous else [{"id": r["id"], "title": r["title"]} for r in todo_rows[:10]],
            }, ""

        _demote_other_focus(c, uid, matched["id"])
        update_task(c, uid, matched["id"], Changes(priority="focus"))
        updated = _serialize_task(find_task(c, uid, matched["id"]), focus_task_id=matched["id"])
    return {"focused": True, "task": updated}, f"切换焦点待办：{updated['title']}"


def _exec_control_pomodoro(args: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any], list[str]]:
    action = str(args.get("action") or "").strip().lower()
    if action not in _POMODORO_ACTIONS:
        raise ValueError("不支持的番茄钟操作，请从 start/pause/reset/start_break/switch_scheme/toggle_immersive 中选择")

    cmd: dict[str, Any] = {"type": "control_pomodoro", "action": action}
    if action == "switch_scheme":
        raw_scheme = str(args.get("scheme") or "").strip()
        normalized = raw_scheme.replace("-", "/")
        if normalized not in ("25/5", "50/10"):
            raise ValueError("switch_scheme 需要提供 scheme='25/5' 或 '50/10'")
        cmd["scheme"] = normalized
        ui_label = f"切换 {normalized} 番茄钟"
    elif action == "toggle_immersive":
        raw_enabled = args.get("enabled")
        enabled = True if raw_enabled is None else bool(raw_enabled)
        cmd["enabled"] = enabled
        ui_label = "开启沉浸伴学" if enabled else "退出沉浸伴学"
    elif action == "start":
        ui_label = "已开始本轮专注"
    elif action == "pause":
        ui_label = "已暂停番茄钟"
    elif action == "reset":
        ui_label = "已重置当前计时"
    else:
        ui_label = "切入休息时间"

    return {"scheduled": True, "command": cmd}, cmd, [ui_label]


def _exec_set_atmosphere(args: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any], list[str]]:
    raw_theme = args.get("theme")
    raw_ambient = args.get("ambient")

    cmd: dict[str, Any] = {"type": "set_atmosphere"}
    labels: list[str] = []

    if raw_theme not in (None, ""):
        theme_key = _THEME_ALIASES.get(str(raw_theme).strip().lower())
        if not theme_key:
            raise ValueError("theme 仅支持 afternoon / dusk / lamp")
        cmd["theme"] = theme_key
        labels.append(f"切换光影：{_THEME_LABELS[theme_key]}")

    if raw_ambient not in (None, ""):
        ambient_key = _AMBIENT_ALIASES.get(str(raw_ambient).strip().lower())
        if not ambient_key:
            raise ValueError("ambient 仅支持 mute / rain / wind")
        cmd["ambient"] = ambient_key
        labels.append(_AMBIENT_LABELS[ambient_key])

    if not labels:
        raise ValueError("请至少指定 theme 或 ambient 其中一项")

    return {"scheduled": True, "command": cmd}, cmd, labels


def execute_capability_sync(
    uid: int, capability: str, arguments: dict[str, Any]
) -> tuple[bool, dict[str, Any], str, str]:
    """Execute one SQLite task capability synchronously (no AI locks)."""
    args = arguments if isinstance(arguments, dict) else {}
    try:
        if capability == "list_tasks":
            result, action = _exec_list_tasks(uid, args)
        elif capability == "add_task":
            result, action = _exec_add_task(uid, args)
        elif capability == "complete_task":
            result, action = _exec_complete_task(uid, args)
        elif capability == "set_focus_task":
            result, action = _exec_set_focus_task(uid, args)
        else:
            return False, {}, f"未知能力：{capability}", ""
    except ValueError as exc:
        return False, {}, str(exc), ""

    if result.get("_rpc_ok") is False:
        err = str(result.pop("_rpc_error", "操作未完成"))
        result.pop("_rpc_ok", None)
        return False, result, err, ""
    return True, result, "", action


class _UserBridge:
    """Single-user WS device connection bound immutably to one local uid."""

    def __init__(
        self,
        manager: "YuiBridgeManager",
        local_uid: int,
        yui_user_id: str,
        *,
        persistent: bool,
        core_url: str,
        core_token: str,
    ) -> None:
        self.manager = manager
        self.local_uid = local_uid
        self.yui_user_id = yui_user_id
        self.persistent = persistent
        self.core_url = core_url
        self.core_token = core_token
        self.online = False
        self.last_used = asyncio.get_running_loop().time()
        self.registered_event = asyncio.Event()
        self._stop = asyncio.Event()
        self._task: asyncio.Task[None] | None = None
        self._seen_push_order: deque[str] = deque(maxlen=256)
        self._seen_push_keys: set[str] = set()
        self._push_persist_lock = asyncio.Lock()

    def start(self) -> None:
        if self._task is None or self._task.done():
            self._stop.clear()
            self._task = asyncio.create_task(
                self._run_loop(), name=f"yui_bridge:{self.local_uid}:{self.yui_user_id}"
            )

    def touch(self) -> None:
        self.last_used = asyncio.get_running_loop().time()

    async def stop(self) -> None:
        self._stop.set()
        self.online = False
        self.registered_event.clear()
        if self._task is not None and not self._task.done():
            self._task.cancel()
            with contextlib.suppress(asyncio.CancelledError, Exception):
                await self._task
        self._task = None

    async def _run_loop(self) -> None:
        backoff = 1.0
        while not self._stop.is_set():
            cfg = settings()
            url = (cfg.get("YUI_CORE_URL") or self.core_url or "").strip().rstrip("/")
            token = (cfg.get("YUI_CORE_TOKEN") or self.core_token or "").strip()
            if not url or not token:
                self.online = False
                self.registered_event.clear()
                if not self.persistent:
                    break
                with contextlib.suppress(TimeoutError):
                    await asyncio.wait_for(self._stop.wait(), timeout=5.0)
                continue

            self.core_url = url
            self.core_token = token
            ws_url = _build_ws_url(url, self.yui_user_id)
            connected_ok = False
            try:
                async with websockets.connect(
                    ws_url,
                    additional_headers={"Authorization": f"Bearer {token}"},
                    open_timeout=5.0,
                    close_timeout=2.0,
                    ping_interval=None,
                ) as ws:
                    connected_ok = await self._session_loop(ws)
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                _LOGGER.debug("Yui WS bridge user=%s reconnect wait: %s", self.yui_user_id, exc)
            finally:
                self.online = False
                self.registered_event.clear()

            if self._stop.is_set() or not self.persistent:
                break

            backoff = 1.0 if connected_ok else min(30.0, backoff * 2.0)
            with contextlib.suppress(TimeoutError):
                await asyncio.wait_for(self._stop.wait(), timeout=backoff)

    async def _session_loop(self, ws: Any) -> bool:
        raw_auth = await asyncio.wait_for(ws.recv(), timeout=6.0)
        auth_msg = json.loads(raw_auth)
        if not isinstance(auth_msg, dict) or auth_msg.get("type") != "auth_ok":
            return False

        hb_interval = float(auth_msg.get("heartbeat_interval_sec") or 25.0)
        keepalive_sec = max(5.0, min(20.0, hb_interval * 0.8))

        await ws.send(
            json.dumps(
                {
                    "type": "register_capabilities",
                    "device_id": DEVICE_ID,
                    "device_name": DEVICE_NAME,
                    "device_type": DEVICE_TYPE,
                    "platform": PLATFORM,
                    "capabilities": CAPABILITIES,
                },
                ensure_ascii=False,
            )
        )

        send_lock = asyncio.Lock()

        async def _send_json(payload: dict[str, Any]) -> None:
            async with send_lock:
                await ws.send(json.dumps(payload, ensure_ascii=False))

        while not self._stop.is_set():
            try:
                raw = await asyncio.wait_for(ws.recv(), timeout=keepalive_sec)
            except TimeoutError:
                await _send_json({"type": "ping"})
                continue

            try:
                msg = json.loads(raw)
            except (TypeError, ValueError):
                continue
            if not isinstance(msg, dict):
                continue

            msg_type = str(msg.get("type") or "").strip()
            if msg_type == "ping":
                await _send_json({"type": "pong", "ts": msg.get("ts") or ""})
            elif msg_type == "pong":
                continue
            elif msg_type == "capabilities_registered":
                self.online = True
                self.registered_event.set()
                _LOGGER.info(
                    "Yui WS registered user=%s device=%s topics=%s",
                    self.yui_user_id,
                    DEVICE_ID,
                    ",".join(WS_TOPICS),
                )
            elif msg_type == "device_invoke":
                asyncio.create_task(self._handle_device_invoke(msg, _send_json))
            elif msg_type in PUSH_EVENT_META:
                asyncio.create_task(self._handle_push_event(msg_type, msg))
            elif msg_type == "error":
                _LOGGER.debug(
                    "Yui WS error frame for user=%s: %s",
                    self.yui_user_id,
                    msg.get("error"),
                )

        return True

    def _remember_push_key(self, key: str) -> bool:
        """Record push dedup key in bounded LRU; return False if already seen."""
        if not key:
            return True
        if key in self._seen_push_keys:
            return False
        if len(self._seen_push_order) == self._seen_push_order.maxlen:
            evicted = self._seen_push_order.popleft()
            self._seen_push_keys.discard(evicted)
        self._seen_push_order.append(key)
        self._seen_push_keys.add(key)
        return True

    async def _handle_push_event(self, msg_type: str, msg: dict[str, Any]) -> None:
        self.touch()
        target_user = str(msg.get("user_id") or "").strip()
        if target_user and target_user != self.yui_user_id:
            _LOGGER.debug(
                "Ignored cross-user WS push event=%s target=%s expected=%s",
                msg_type,
                target_user,
                self.yui_user_id,
            )
            return

        payload = msg.get("payload") if isinstance(msg.get("payload"), dict) else {}
        event_id = str(msg.get("event_id") or "").strip()
        dedup_key = f"ev:{event_id}" if event_id else ""
        if not dedup_key:
            raw_mid = payload.get("message_id")
            if raw_mid is not None and str(raw_mid).strip():
                dedup_key = f"msg:{msg_type}:{str(raw_mid).strip()}"

        if dedup_key and not self._remember_push_key(dedup_key):
            return

        async with self._push_persist_lock:
            await asyncio.to_thread(self._persist_push_message_sync, msg_type, msg, dedup_key)

    def _persist_push_message_sync(
        self, msg_type: str, msg: dict[str, Any], dedup_key: str
    ) -> None:
        meta_tag = PUSH_EVENT_META.get(msg_type)
        if not meta_tag:
            return
        payload = msg.get("payload") if isinstance(msg.get("payload"), dict) else {}
        raw_text = str(payload.get("reply") or payload.get("text") or "").strip()
        if not raw_text and isinstance(payload.get("reminder"), dict):
            raw_text = str(
                payload["reminder"].get("title") or payload["reminder"].get("text") or ""
            ).strip()
        if not raw_text:
            return
        text = raw_text[:2000]

        raw_action = str(payload.get("action") or "neutral").strip().lower()
        action = raw_action if raw_action in _VALID_ACTIONS else "neutral"

        now_dt = datetime.now(timezone.utc)
        now_iso = now_dt.isoformat(timespec="seconds")
        cutoff_iso = (now_dt - timedelta(seconds=120)).isoformat(timespec="seconds")

        with db(True) as c:
            if dedup_key:
                seen_row = c.execute(
                    """SELECT 1 FROM web_chat_messages
                       WHERE user_id=? AND source_event_id=? LIMIT 1""",
                    (self.local_uid, dedup_key),
                ).fetchone()
                if seen_row:
                    return

            dup_row = c.execute(
                """SELECT 1 FROM web_chat_messages
                   WHERE user_id=? AND role='assistant' AND meta_tag=? AND content=?
                     AND created_at >= ?
                   LIMIT 1""",
                (self.local_uid, meta_tag, text, cutoff_iso),
            ).fetchone()
            if dup_row:
                return

            c.execute(
                """INSERT INTO web_chat_messages(
                       user_id, role, content, meta_tag, action, source_event_id, created_at
                   ) VALUES(?, 'assistant', ?, ?, ?, ?, ?)""",
                (self.local_uid, text, meta_tag, action, dedup_key, now_iso),
            )
            c.execute(
                """DELETE FROM web_chat_messages
                   WHERE user_id=? AND id NOT IN (
                       SELECT id FROM web_chat_messages WHERE user_id=? ORDER BY id DESC LIMIT 100
                   )""",
                (self.local_uid, self.local_uid),
            )

    async def _handle_device_invoke(self, msg: dict[str, Any], send_json: Any) -> None:
        self.touch()
        payload = msg.get("payload") if isinstance(msg.get("payload"), dict) else {}
        request_id = str(payload.get("request_id") or "").strip()
        if not request_id:
            return

        target_user = str(msg.get("user_id") or "").strip()
        target_device = str(payload.get("device_id") or "").strip()
        capability = str(payload.get("capability") or "").strip()
        arguments = payload.get("arguments")

        if target_user and target_user != self.yui_user_id:
            await send_json(
                {
                    "type": "invoke_result",
                    "request_id": request_id,
                    "ok": False,
                    "result": {},
                    "error": "跨用户设备调用已拒绝",
                }
            )
            return

        if target_device and target_device != DEVICE_ID:
            await send_json(
                {
                    "type": "invoke_result",
                    "request_id": request_id,
                    "ok": False,
                    "result": {},
                    "error": f"设备标识不匹配：{target_device}",
                }
            )
            return

        if arguments is not None and not isinstance(arguments, dict):
            await send_json(
                {
                    "type": "invoke_result",
                    "request_id": request_id,
                    "ok": False,
                    "result": {},
                    "error": "arguments 必须是 JSON 对象",
                }
            )
            return

        clean_args = arguments or {}
        if capability in ("control_pomodoro", "set_atmosphere"):
            try:
                if capability == "control_pomodoro":
                    result, cmd, ui_labels = _exec_control_pomodoro(clean_args)
                else:
                    result, cmd, ui_labels = _exec_set_atmosphere(clean_args)
                ok, error = True, ""
                self.manager.record_client_command(self.local_uid, cmd, ui_labels)
            except ValueError as exc:
                ok, result, error = False, {}, str(exc)
        else:
            ok, result, error, action_label = await asyncio.to_thread(
                execute_capability_sync,
                self.local_uid,
                capability,
                clean_args,
            )
            if ok and action_label:
                self.manager.record_task_action(self.local_uid, action_label)

        with contextlib.suppress(Exception):
            await send_json(
                {
                    "type": "invoke_result",
                    "request_id": request_id,
                    "ok": ok,
                    "result": result,
                    "error": error,
                }
            )


class YuiBridgeManager:
    """Manage owner persistent WS bridge and bounded idle-evicted non-owner bridges."""

    MAX_EPHEMERAL_BRIDGES = 8
    EPHEMERAL_IDLE_TTL_SEC = 180.0

    def __init__(self) -> None:
        self._bridges: dict[int, _UserBridge] = {}
        self._active_turns: dict[int, list[TurnBuffer]] = {}
        self._reaper_task: asyncio.Task[None] | None = None
        self._started = False

    async def start(self) -> None:
        self._started = True
        cfg = settings()
        base = str(cfg.get("YUI_CORE_URL") or "").strip().rstrip("/")
        token = str(cfg.get("YUI_CORE_TOKEN") or "").strip()
        owners = sorted(owner_uids(cfg))
        if base and token and owners:
            await self._start_or_refresh_bridge(
                owners[0], "owner", persistent=True, core_url=base, core_token=token
            )
        if self._reaper_task is None or self._reaper_task.done():
            self._reaper_task = asyncio.create_task(self._reaper_loop(), name="yui_bridge_reaper")

    async def stop(self) -> None:
        self._started = False
        if self._reaper_task is not None and not self._reaper_task.done():
            self._reaper_task.cancel()
            with contextlib.suppress(asyncio.CancelledError, Exception):
                await self._reaper_task
        self._reaper_task = None
        bridges = list(self._bridges.values())
        self._bridges.clear()
        for item in bridges:
            await item.stop()
        self._active_turns.clear()

    async def _reaper_loop(self) -> None:
        while self._started:
            await asyncio.sleep(30.0)
            now = asyncio.get_running_loop().time()
            stale_uids = [
                uid
                for uid, item in self._bridges.items()
                if not item.persistent
                and not self._active_turns.get(uid)
                and (now - item.last_used) > self.EPHEMERAL_IDLE_TTL_SEC
            ]
            for uid in stale_uids:
                item = self._bridges.pop(uid, None)
                if item is not None:
                    await item.stop()

    async def _start_or_refresh_bridge(
        self,
        uid: int,
        yui_user_id: str,
        *,
        persistent: bool,
        core_url: str,
        core_token: str,
    ) -> _UserBridge:
        existing = self._bridges.get(uid)
        if existing is not None:
            if (
                existing.yui_user_id != yui_user_id
                or existing.persistent != persistent
                or existing.core_url != core_url
                or existing.core_token != core_token
            ):
                await existing.stop()
                self._bridges.pop(uid, None)
            else:
                existing.touch()
                existing.start()
                return existing

        if not persistent:
            ephemeral = [b for b in self._bridges.values() if not b.persistent]
            if len(ephemeral) >= self.MAX_EPHEMERAL_BRIDGES:
                oldest = min(ephemeral, key=lambda b: b.last_used)
                self._bridges.pop(oldest.local_uid, None)
                await oldest.stop()

        created = _UserBridge(
            self,
            uid,
            yui_user_id,
            persistent=persistent,
            core_url=core_url,
            core_token=core_token,
        )
        self._bridges[uid] = created
        created.start()
        return created

    def is_online(self, uid: int) -> bool:
        item = self._bridges.get(uid)
        return bool(item and item.online and item.registered_event.is_set())

    async def ensure_user_online(
        self, uid: int, cfg: dict[str, Any] | None = None, *, wait_sec: float = 1.5
    ) -> bool:
        cfg = cfg if cfg is not None else settings()
        base = str(cfg.get("YUI_CORE_URL") or "").strip().rstrip("/")
        token = str(cfg.get("YUI_CORE_TOKEN") or "").strip()
        if not base or not token:
            return False

        yui_user_id, is_owner = resolve_yui_identity(uid, cfg)
        item = await self._start_or_refresh_bridge(
            uid,
            yui_user_id,
            persistent=is_owner,
            core_url=base,
            core_token=token,
        )
        if item.online and item.registered_event.is_set():
            return True
        with contextlib.suppress(TimeoutError):
            await asyncio.wait_for(item.registered_event.wait(), timeout=max(0.1, wait_sec))
        return bool(item.online and item.registered_event.is_set())

    def begin_turn(self, uid: int) -> TurnBuffer:
        buf = TurnBuffer()
        self._active_turns.setdefault(uid, []).append(buf)
        return buf

    def record_task_action(self, uid: int, label: str) -> None:
        clean = (label or "").strip()
        if not clean:
            return
        for buf in self._active_turns.get(uid, ()):
            buf.task_actions.append(clean)

    def record_client_command(
        self, uid: int, command: dict[str, Any], ui_labels: list[str]
    ) -> None:
        for buf in self._active_turns.get(uid, ()):
            buf.client_commands.append(dict(command))
            for lbl in ui_labels:
                clean = (lbl or "").strip()
                if clean and clean not in buf.ui_actions:
                    buf.ui_actions.append(clean)

    def end_turn(self, uid: int, buf: TurnBuffer) -> TurnBuffer:
        bucket = self._active_turns.get(uid)
        if bucket is not None:
            with contextlib.suppress(ValueError):
                bucket.remove(buf)
            if not bucket:
                self._active_turns.pop(uid, None)
        return buf


bridge = YuiBridgeManager()
