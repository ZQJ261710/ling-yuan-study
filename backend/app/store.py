import json
from datetime import datetime, timedelta, timezone
from typing import Annotated, Literal
from uuid import uuid4

from fastapi import HTTPException, Query
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints

from .core import is_owner_uid, local_now

Identifier = Annotated[str, StringConstraints(min_length=1, max_length=128, pattern=r"^[a-zA-Z0-9_.:-]+$")]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]
Step = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Offset = Annotated[int, Query(ge=-720, le=840)]
Status = Literal["todo", "done"]
Priority = Literal["normal", "focus"]
Mode = Literal["25-5", "50-10"]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class Preferences(Input):
    theme: Literal["day", "dusk", "night"] | None = None
    scheme: Mode | None = None
    sound: Literal["mute", "rain", "breeze"] | None = None
    audio_linked: bool | None = None
    linked_sound: Literal["rain", "breeze"] | None = None


class Task(Input):
    id: Identifier = Field(default_factory=lambda: uuid4().hex)
    title: Title
    priority: Priority = "normal"
    status: Status = "todo"
    pomodoro_dots: int = Field(default=0, ge=0, le=1000000)
    substeps: list[Step] = Field(default_factory=list, max_length=3)


class Changes(Input):
    title: Title | None = None
    status: Status | None = None
    priority: Priority | None = None
    substeps: list[Step] | None = Field(default=None, max_length=3)


class Session(Input):
    id: Identifier = Field(default_factory=lambda: uuid4().hex)
    task_id: Identifier | None = None
    task_title: Title = "自由专注"
    duration_minutes: int = Field(ge=1, le=1440)
    mode: Mode = "25-5"
    started_at: AwareDatetime | None = None
    completed_at: AwareDatetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Merge(Input):
    tasks: list[Task] = Field(default_factory=list, max_length=2000)
    sessions: list[Session] = Field(default_factory=list, max_length=3000)
    # 游客导入只补缺失行；离线编辑只修改实际变更的字段。
    changes: dict[Identifier, Changes] = Field(default_factory=dict, max_length=2000)
    deleted_ids: list[Identifier] = Field(default_factory=list, max_length=2000)
    preferences: Preferences | None = None
    guest: bool = True
    today_only: bool = False


def profile(c, uid):
    row = dict(c.execute("SELECT id,username,nickname,preferences_json,created_at FROM users WHERE id=?",
                         (uid,)).fetchone())
    row["preferences"] = json.loads(row.pop("preferences_json"))
    row["is_owner"] = is_owner_uid(uid)
    return row


def preferences(c, uid, data):
    prefs = profile(c, uid)["preferences"]
    prefs.update(data.model_dump(exclude_none=True))
    c.execute("UPDATE users SET preferences_json=? WHERE id=?", (json.dumps(prefs), uid))


def task_dict(row):
    if not row:
        raise HTTPException(404, "没有找到任务")
    task = dict(row)
    task["substeps"] = json.loads(task.pop("substeps_json"))
    return task


def find_task(c, uid, tid):
    return task_dict(c.execute("SELECT * FROM tasks WHERE user_id=? AND id=? AND deleted=0",
                               (uid, tid)).fetchone())


def get_tasks(c, uid):
    return [task_dict(t) for t in c.execute(
        "SELECT * FROM tasks WHERE user_id=? AND deleted=0 ORDER BY rowid DESC", (uid,))]


def create_task(c, uid, t):
    return c.execute("""INSERT INTO tasks(user_id,id,title,status,priority,pomodoro_dots,substeps_json)
        VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,id) DO NOTHING""",
        (uid, t.id, t.title, t.status, t.priority, t.pomodoro_dots, json.dumps(t.substeps))).rowcount


def update_task(c, uid, tid, patch):
    c.execute("""UPDATE tasks SET title=coalesce(?,title),status=coalesce(?,status),
        priority=coalesce(?,priority),substeps_json=coalesce(?,substeps_json),
        updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND id=? AND deleted=0""",
        (patch.title, patch.status, patch.priority,
         json.dumps(patch.substeps) if patch.substeps is not None else None, uid, tid))


def delete_task(c, uid, tid):
    # 保留主键，旧设备重传同一创建请求时不会把删除的任务带回来。
    return c.execute("""UPDATE tasks SET deleted=1,title='',substeps_json='[]',updated_at=CURRENT_TIMESTAMP
        WHERE user_id=? AND id=? AND deleted=0""", (uid, tid)).rowcount


def record(c, uid, item, offset, guest=False):
    end = item.completed_at.astimezone(local_now(offset).tzinfo)
    start = (item.started_at.astimezone(end.tzinfo) if item.started_at
             else end - timedelta(minutes=item.duration_minutes))
    if start > end:
        raise HTTPException(422, "开始时间应早于完成时间")
    title = item.task_title
    if item.task_id:
        row = c.execute("SELECT title,deleted FROM tasks WHERE user_id=? AND id=?",
                        (uid, item.task_id)).fetchone()
        if not row:
            raise HTTPException(404, "没有找到任务")
        title = row["title"] or title
    inserted = c.execute("""INSERT INTO focus_sessions
        (user_id,id,task_id,task_title,duration_minutes,mode,started_at,completed_at,local_date)
        VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id,id) DO NOTHING""",
        (uid, item.id, item.task_id, title, item.duration_minutes, item.mode,
         start.isoformat(), end.isoformat(), end.date().isoformat())).rowcount
    if inserted and item.task_id and not guest:
        c.execute("""UPDATE tasks SET pomodoro_dots=pomodoro_dots+1,updated_at=CURRENT_TIMESTAMP
                     WHERE user_id=? AND id=?""", (uid, item.task_id))
    return bool(inserted)


def ledger(c, uid, offset, limit=None, skip=0, today_only=False):
    today = local_now(offset).date()
    totals = c.execute("""SELECT count(*) AS total_sessions,coalesce(sum(duration_minutes),0) AS total_minutes,
        count(CASE WHEN local_date=? THEN 1 END) AS today_sessions,
        coalesce(sum(CASE WHEN local_date=? THEN duration_minutes END),0) AS today_minutes
        FROM focus_sessions WHERE user_id=?""", (str(today), str(today), uid)).fetchone()
    expected = today
    streak = 0
    for (day,) in c.execute("""SELECT DISTINCT local_date FROM focus_sessions
            WHERE user_id=? AND local_date<=? ORDER BY local_date DESC""", (uid, str(today))):
        if not streak and day == str(today - timedelta(days=1)):
            expected -= timedelta(days=1)
        if day != str(expected):
            break
        streak += 1
        expected -= timedelta(days=1)
    rows = c.execute("""SELECT id,task_id,task_title,duration_minutes,mode,started_at,completed_at,local_date
          FROM focus_sessions WHERE user_id=? AND (? IS NULL OR local_date=?)
          ORDER BY local_date DESC,completed_at DESC LIMIT ? OFFSET ?""",
          (uid, str(today) if today_only else None, str(today), limit or -1, skip))
    return {"sessions": [dict(row) for row in rows],
            "stats": {**dict(totals), "streak": streak, "date": str(today)}}


def merge(c, uid, body, offset):
    for task in reversed(body.tasks):
        create_task(c, uid, task)
    for tid, patch in body.changes.items():
        update_task(c, uid, tid, patch)
    for entry in body.sessions:
        record(c, uid, entry, offset, body.guest)
    for tid in body.deleted_ids:
        delete_task(c, uid, tid)
    if body.preferences and body.preferences.model_fields_set:
        preferences(c, uid, body.preferences)
    return {"tasks": get_tasks(c, uid), "user": profile(c, uid),
            **ledger(c, uid, offset, today_only=body.today_only)}
