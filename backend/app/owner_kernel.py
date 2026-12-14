"""Owner-only proxy routes for inspecting and managing the local yui-kernel."""

from __future__ import annotations

import asyncio
from typing import Annotated, Any, Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field, StringConstraints

from .core import require_owner, settings
from .store import Identifier, Input

router = APIRouter(prefix="/owner/kernel", dependencies=[Depends(require_owner)])
Owner = Annotated[int, Depends(require_owner)]


class KernelPersonaPatch(Input):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)] | None = None
    description: Annotated[str, StringConstraints(strip_whitespace=True, max_length=400)] | None = None
    system_prompt: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=12000)] | None = None
    life_profile: Annotated[str, StringConstraints(strip_whitespace=True, max_length=4000)] | None = None
    existence_mode: Literal["digital_ai", "human_companion"] | None = None


class KernelMemoryCreate(Input):
    persona_id: Identifier | None = None
    content: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1200)]
    category: Literal["preference", "event", "promise", "relationship", "fact"] = "fact"
    keywords: str | list[str] = ""
    importance: float = Field(default=0.7, ge=0.0, le=1.0)
    source_excerpt: str = Field(default="", max_length=240)
    status: Literal["active", "pinned", "archived"] = "active"


class KernelMemoryPatch(Input):
    content: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1200)] | None = None
    category: Literal["preference", "event", "promise", "relationship", "fact"] | None = None
    keywords: str | list[str] | None = None
    importance: float | None = Field(default=None, ge=0.0, le=1.0)
    source_excerpt: str | None = Field(default=None, max_length=240)
    status: Literal["active", "pinned", "archived"] | None = None


def _kernel_config() -> tuple[str, str]:
    cfg = settings()
    base = str(cfg.get("YUI_CORE_URL") or "").strip().rstrip("/")
    token = str(cfg.get("YUI_CORE_TOKEN") or "").strip()
    if not base or not token:
        raise HTTPException(503, "内核服务未配置")
    return base, token


async def _proxy_request(
    method: str,
    path: str,
    *,
    params: dict[str, Any] | None = None,
    json_body: dict[str, Any] | None = None,
    require_auth: bool = True,
) -> dict[str, Any]:
    base, token = _kernel_config()
    headers = {"Authorization": f"Bearer {token}"} if require_auth else {}
    try:
        async with asyncio.timeout(8.0), httpx.AsyncClient(timeout=8.0, trust_env=False) as client:
            response = await client.request(
                method,
                f"{base}{path}",
                params=params,
                json=json_body,
                headers=headers,
            )
    except (httpx.HTTPError, httpx.InvalidURL, TimeoutError, OSError):
        raise HTTPException(503, "无法连接内核服务") from None

    try:
        data = response.json()
    except ValueError:
        data = {}

    if response.status_code >= 500:
        raise HTTPException(503, "内核服务响应异常")
    if response.status_code >= 400:
        detail = data.get("detail") if isinstance(data, dict) else None
        raise HTTPException(
            response.status_code,
            str(detail) if isinstance(detail, str) and detail.strip() else "内核请求被拒绝",
        )
    return data if isinstance(data, dict) else {"ok": True, "data": data}


@router.get("/overview")
async def kernel_overview(_uid: Owner):
    health, state, usage_day, usage_all = await asyncio.gather(
        _proxy_request("GET", "/health", require_auth=False),
        _proxy_request("GET", "/v1/state", params={"user_id": "owner"}),
        _proxy_request("GET", "/v1/usage", params={"scope": "day", "user_id": "owner"}),
        _proxy_request("GET", "/v1/usage", params={"scope": "all", "user_id": "owner"}),
    )
    return {
        "ok": True,
        "health": health,
        "state": state,
        "usage_day": usage_day.get("usage") if isinstance(usage_day, dict) else usage_day,
        "usage_all": usage_all.get("usage") if isinstance(usage_all, dict) else usage_all,
    }


@router.get("/personas")
async def list_kernel_personas(_uid: Owner):
    return await _proxy_request("GET", "/v1/personas")


@router.patch("/personas/{persona_id}")
async def patch_kernel_persona(_uid: Owner, persona_id: Identifier, body: KernelPersonaPatch):
    payload = body.model_dump(exclude_none=True)
    if not payload:
        raise HTTPException(422, "请至少修改一个字段")
    return await _proxy_request("PATCH", f"/v1/personas/{persona_id}", json_body=payload)


@router.get("/memory")
async def list_kernel_memories(_uid: Owner):
    return await _proxy_request(
        "GET",
        "/v1/memory",
        params={"user_id": "owner", "status": "all", "category": "all"},
    )


@router.post("/memory")
async def create_kernel_memory(_uid: Owner, body: KernelMemoryCreate):
    payload = body.model_dump(exclude_none=True)
    payload["user_id"] = "owner"
    return await _proxy_request("POST", "/v1/memory", json_body=payload)


@router.patch("/memory/{memory_id}")
async def patch_kernel_memory(_uid: Owner, memory_id: int, body: KernelMemoryPatch):
    payload = body.model_dump(exclude_none=True)
    if not payload:
        raise HTTPException(422, "请至少修改一个字段")
    payload["user_id"] = "owner"
    return await _proxy_request("PATCH", f"/v1/memory/{memory_id}", json_body=payload)


@router.delete("/memory/{memory_id}")
async def delete_kernel_memory(_uid: Owner, memory_id: int):
    return await _proxy_request(
        "DELETE",
        f"/v1/memory/{memory_id}",
        params={"user_id": "owner"},
    )
