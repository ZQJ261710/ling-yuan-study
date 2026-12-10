# 零源的暖阳书房 · Ling Yuan Study

原创角色（OC）女儿 **“零源（Ling Yuan）”** 的个人主题网站，定位为 **“暖阳书房互动小屋 + 绘本风画师约稿手账”**。

- **在线预览（GitHub Pages）**：https://zqj261710.github.io/ling-yuan-study/
- **仓库地址**：https://github.com/ZQJ261710/ling-yuan-study

---

## 核心特色

1. **暖阳书房（首页主视觉 + 轻互动）**
   - 按本地时间自动感应昼夜氛围（白天暖阳 / 傍晚余晖 / 夜晚暖黄台灯），并在顶栏支持手动昼夜预览切换。
   - **“外静内皮”迎宾**：初入书房时文静慢热，停留片刻或互动一次后自然切换到放松话痨状态。
   - **三大不挡脸互动彩蛋**：头顶大呆毛（开心翘起 / 认真绷直 / 害羞耷拉）、米白色垂耳兔布偶（关心爸爸 / 撒娇 / 小大人歪理）、深蓝天鹅绒珍珠发夹（秘密小纸条卡片）。
2. **双模式书签开关（日常陪伴 ↔ 小小优等生）**
   - 切换至 **小小优等生模式** 后，主立绘切换为藏书阁专注态，展开 **“源源的书房工作台”**。
   - 工作台内置支持 `localStorage` 持久化的便签待办、一键复制归档卡片模板，以及预留外部 API 位点（`VITE_LINGYUAN_API_URL`）的轻量对话便签框（含严谨回答与“不会就呆毛耷拉诚实认怂”防幻觉机制）。
3. **画师约稿手账（摊开的精装设定本）**
   - 完整基础档案（7 岁 / 5～5.5 头身 / 柔和婴儿肥）、可高清放大的官方三视图与全身穿搭参考。
   - **5 组水彩一键吸色卡**：点击色块即可复制 Hex 色值并弹出轻巧提示。
   - 完整服设外观清单 + 斜贴手写风 **画师避雷便利贴**（严禁任何科幻全息光效与面部编号贴纸）。
4. **拍立得画廊 & 书房碎碎念日记**
   - 和纸胶带拍立得相册墙（立绘插画 / 设定参考 / Q 版表情包分类筛选），支持高清 Lightbox 查看画师署名、日期与一句话故事。
   - 手账便签风书房日记，支持按 `全部 / 书房日常 / 歪理集锦 / 优等生笔记` 筛选。

---

## 技术栈

- React 18 + TypeScript + Vite 6
- Tailwind CSS 3（自定义暖阳纸张肌理与角色色卡）
- Framer Motion（柔和绘本动效）
- Lucide React（清新线框图标）

---

## 本地启动与构建

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发服务器（默认 http://localhost:5173/）
npm run dev

# 3. 执行类型检查与生产构建（默认按 GitHub Pages 子路径 /ling-yuan-study/ 构建）
npm run build

# 4. 本地预览生产构建产物（自动在 /ling-yuan-study/ 子路径下验证静态资源）
npm run preview
```

### 可选：接入真实对话 API

如需将「小小优等生」对话便签框接入自定义后端，可在根目录创建 `.env.local`：

```bash
VITE_LINGYUAN_API_URL=https://your-api-endpoint.example.com/lingyuan
```

接口接收 `POST` JSON `{ "prompt": string, "mode": "scholar" }`，返回 `{ "opening"?: string, "body": string, "closing"?: string, "honestFallback"?: boolean }`。未配置时自动使用内置严谨本地演示与诚实认怂机制。

---

## 目录结构

```text
ling-yuan-study/
├── .github/workflows/deploy.yml      # main 分支自动部署至 GitHub Pages
├── public/assets/                    # 优化后的网页展示立绘、三视图、头像与表情包
│   ├── portraits/
│   ├── reference/
│   ├── avatars/
│   └── stickers/
├── src/
│   ├── data/lingyuanData.ts          # 全站文案、台词、色卡、彩蛋锚点与图片统一映射
│   ├── styles/theme.css              # 暖阳纸张肌理、昼夜光影与和纸胶带样式
│   ├── components/
│   │   ├── StudyHeader.tsx
│   │   ├── SunlitStudyHero.tsx
│   │   ├── ModeBookmarkSwitcher.tsx
│   │   ├── HonorStudentDesk.tsx
│   │   ├── CommissionJournal.tsx
│   │   ├── PolaroidGallery.tsx
│   │   ├── StudyDiary.tsx
│   │   └── StudyFooter.tsx
│   ├── App.tsx
│   └── main.tsx
├── ASSETS_GUIDE.md                   # 素材替换、新增约稿与微调彩蛋坐标指南
└── vite.config.ts
```

---

## 素材替换与新增指南

详细素材规范、新增拍立得约稿图与微调立绘彩蛋坐标步骤，请查看 [ASSETS_GUIDE.md](./ASSETS_GUIDE.md)。
