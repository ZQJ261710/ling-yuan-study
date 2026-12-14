# 零源书房 API

使用 Python 3.11+、单 worker Uvicorn 和本机 SQLite。前端仍可独立部署。只对「小小优等生」同步任务、专注流水和偏好，不上传日常陪伴纸条。

## 本地运行与自检

在 backend 目录下运行。Windows 可将 .venv/bin/ 替换成 .venv/Scripts/，复制文件用 Copy-Item。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cp .env.example .env
.venv/bin/python selfcheck.py
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```

自检独占 8000，先停开发服务，或用 CHECK_PORT 指定另一空闲端口。自检使用临时目录、随机密码和模拟模型，无需外网或付费密钥。服务启动后可查 /api/health 和 /docs。

前端在**仓库根目录**的 .env.local 中写入 `VITE_API_BASE_URL=http://127.0.0.1:8000`，重启 npm run dev。填服务根地址，不带 /api。留空时不发云端请求。上线将它改成 HTTPS 根地址，在 Cloudflare Pages 或 EdgeOne 的构建环境中设置并重新构建。GitHub Pages 在仓库 Settings → Secrets and variables → Actions → Variables 设置同名变量再重跑部署。构建变量对浏览器公开，严禁把模型密钥、JWT 密钥或邀请码放入 VITE_ 变量。

## 服务器安装

Debian 12 / Ubuntu 24.04 等使用 systemd 的主机，先安装 python3、python3-venv 和 ca-certificates。将 backend 代码目录上传到服务器，排除 .venv、data、缓存和本地密钥。在上传的 backend 目录运行：

```sh
sudo sh deploy/install.sh
sudoedit /opt/lingyuan/backend/.env
sudo systemctl restart lingyuan-api
curl -fsS http://127.0.0.1:8000/api/health
systemctl show lingyuan-api -p MemoryCurrent -p MemoryPeak
sudo journalctl -u lingyuan-api -n 40 --no-pager
```

脚本创建低权限系统用户、虚拟环境和开机服务。首次使用上传目录中的 .env，若没有则从模板生成随机邀请码，之后保留安装目录的 .env 和 data。更新代码后重跑脚本。服务只听回环地址。按约 100 MiB 常驻目标配置，MemoryHigh=100M，MemoryMax=160M。内存会随历史记录、并发和平台变化，硬上限可能触发重启。先在目标机检查实际峰值。不要再起多个 worker。

如机器需要 1 GiB swap，先检查 swapon --show、磁盘余量及文件系统支持。以下可选命令在常规 ext4 主机使用独立新文件，已有同名文件时停止。

```sh
sudo sh -ec 'test ! -e /lingyuan.swap && umask 077 && dd if=/dev/zero of=/lingyuan.swap bs=1M count=1024 status=progress conv=excl && mkswap /lingyuan.swap && swapon /lingyuan.swap && echo "/lingyuan.swap none swap sw 0 0" >> /etc/fstab'
```

### HTTPS

- 有域名时让 DNS 指向服务器，开放 80/443。把 deploy/Caddyfile.example 中域名替换成自己的 API 域名并追加至现有 Caddyfile。执行 `sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy`。参见 [Caddy 反向代理](https://caddyserver.com/docs/quick-starts/reverse-proxy)。
- 暂无域名时，按 [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) 安装 cloudflared。先配置邀请码，再在服务器执行 `cloudflared tunnel --url http://127.0.0.1:8000`。保持进程运行，访问输出的 https://随机名.trycloudflare.com/api/health，将根地址填入前端构建变量。临时隧道只适合试用，重启地址会变，长期运行请改用固定域名或命名隧道。
- CORS_ORIGINS 是允许的**前端**来源列表，包含协议、域名及非默认端口，逗号分隔。GitHub Pages 填 https://zqj261710.github.io，不能附加项目路径。模板已含本地和 Cloudflare Pages，EdgeOne 要补实际域名。修改 CORS 或 JWT_SECRET 后重启。对外服务建议在代理限制请求体和登录、注册频率。CORS 不能代替鉴权。

## 模型及数据边界

修改后端 .env 中的 LLM_BASE_URL、LLM_API_KEY、LLM_MODEL、LLM_TIMEOUT_SECONDS（以及可选的 LLM_CHAT_TIMEOUT_SECONDS；当 LLM_TIMEOUT_SECONDS 为默认 8 秒时，工作台问答默认放宽至 25 秒）。下次未缓存调用按新配置请求 /chat/completions，不需重启。进程环境变量优先于文件，不要同时设置相同键。模板按需求预填 deepseek-chat，实际模型名以供应商账号可用列表为准。参阅 [DeepSeek](https://api-docs.deepseek.com/)、[Gemini](https://ai.google.dev/gemini-api/docs/openai)、[OpenRouter](https://openrouter.ai/docs/quickstart)。仅使用受信任的 HTTPS 服务。调用可能包含昵称、任务标题、计数和三项记忆，不发送密码、邀请码或 JWT。

邀请码为空即开放。AI_DAILY_LIMIT_PER_USER 默认为 25，设 0 禁用。按账号和 UTC 日原子预扣，已发出的失败请求也计数。无 Key、超限、超时或无效输出返回 HTTP 200 和 source=fallback。问候按客户端自然日和时段缓存，反馈按记录缓存。后台提炼采用最近 20 轮的本地统计，不增加模型调用。手动清空会删除三项备注及问候，不删除历史账本或已生成步骤。后续新专注会继续产生记忆。

密码使用随机盐及 PBKDF2-HMAC-SHA256，参照 [OWASP 密码存储指南](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)。JWT 有效期 30 天。JWT_SECRET 为空时首次生成 data/.jwt-key，妥善备份；轮换会使旧登录失效。前端按服务地址和账号隔离本机缓存，退出清除当前凭证，待传数据留给原账号。浏览器存储不是加密保险箱，请避免在不可信共享设备使用。数据库在 data/lingyuan.db，启用 WAL。运行时用 SQLite .backup 备份，或停服备份整个 data 目录，切勿只拷贝活跃的 db 主文件。

## 同步约定

- 游客账本按日归档到浏览器，首次合并成功后清空该游客副本，原账号仍可访问。首次导入返回完整快照，日常同步传 `today_only: true`，只取当天流水，累计时长和连续天数仍按全部记录计算。
- 接口前缀 /api，Authorization 使用 Bearer JWT。注册传 username、password、nickname、invite_code，返回 access_token 和 user。用 /auth/preferences 更新 theme、scheme、sound、audio_linked、linked_sound。
- /sync/merge 以账号和客户端稳定 id 去重，游客提交已有墨点和 sessions，不重复加点。常规同步传 guest=false、新建 tasks、局部 changes、deleted_ids、sessions 与 preferences。任务删除保留编号防旧请求复活，同字段最后提交生效。快照含所有未删任务、账本及统计。大历史可用 GET /sessions?limit=100&offset=0 分页。时间采用带时区 ISO 8601，tz_offset 为当地相对 UTC 的分钟偏移，打卡日按入账时当地日期计算。
- POST /sessions 的 id 作为重试键。POST /ai/session-feedback 传 session_id，POST /ai/breakdown 传 task_id 和 title。PATCH /memory 传指定字段，或传 {"clear":true}。仅能访问本人记录。
- `POST /api/ai/chat` 使用 Bearer JWT，接收 `{"prompt":"早上好"}`，上限 2000 字符，返回 `text` 和 `source`。工作台登录后发送问题、昵称和本人学习记忆给配置的模型（若配置了内网 `yui-kernel` 则优先转发并保留 `owner`/`study_<uid>` 隔离，失败自动回退 DeepSeek）。四项 AI 功能共享每日额度。成功回复自动写入 `web_chat_messages`（每账号裁剪保留最近 100 条），可通过 `GET /api/ai/chat/history?limit=40` 按时间正序读取、`DELETE /api/ai/chat/history` 仅清空网页展示历史（不动 `user_memory` 与 `yui-kernel`）。访客或云端不可用时，工作台显示本地回复并使用浏览器本机历史。
