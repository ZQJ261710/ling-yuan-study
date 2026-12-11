# 零源的暖阳书房 · Ling Yuan Study

原创角色（OC）女儿 **“零源（Ling Yuan）”** 的个人单屏主题小屋，采用 **日系绘本电子手账 / 独立视觉小说主界面** 体验（固定 `100dvh` 单屏定格，零整页滚动，零 SaaS 卡片模板）。

- **在线预览（GitHub Pages）**：https://zqj261710.github.io/ling-yuan-study/
- **仓库地址**：https://github.com/ZQJ261710/ling-yuan-study

---

## 核心设计特点

1. **`100dvh` 单屏暖阳书房**
   - 合并单行 `1px` 细线页眉：整合标题、`日常陪伴 | 小小优等生` 切换与 `午后 / 余晖 / 台灯` 光影氛围（默认按本地时间自动感应）。
   - 全屏轻量 Canvas 纸张纤维噪点、午后斜窗光影与缓慢漂浮微尘（遵循 `prefers-reduced-motion` 并在切出标签页时自动暂停）。
   - 博物馆级 `1px` 双线装裱主立绘：画面内 3 枚极简菱形锚点（`呆毛` / `珍珠发夹` / `垂耳兔`）默认极淡、悬停画框轻柔浮现，右下角仅留一枚低调的 `纯净` 开关。
2. **极简绘本对话栏（去说明书化）**
   - 仅保留方框头像、`零源` 与极简 `1px` 呆毛微动效、台词正文及右下角单行交互按钮，完全通过台词自然呈现“外静内皮”的慢热与放松反差。
3. **三枚纯文字竖排纸质书签抽屉（关闭即回归安静书房）**
   - **`书桌工作台`**：切换至「小小优等生」时保持首页书房安静，仅轻亮该书签由你手动展开；内部以 `便签待办`（`localStorage` 持久化）、`优等生对话`（预留 `VITE_LINGYUAN_API_URL` 接入位点与呆毛耷拉诚实认怂机制）、`归档卡` 三枚纸页签组织。
   - **`画师约稿卡`**：居中对开精装手账，包含 `1px` 细线基础档案表、可全屏放大的官方三视图与全身参考、5 组平直纸条一键吸色卡、完整外观清单与克制微倾的「画师避雷便利贴」。
   - **`碎碎念`**：散文集式横线日记页，纯文字细线标签筛选（`全部 / 书房日常 / 歪理集锦 / 优等生笔记`）。

---

## 技术栈

- React 18 + TypeScript + Vite 6
- Tailwind CSS 3（定制暖米纸张色系与 `1px` 深藏青细线样式）
- Framer Motion（克制纸页过渡与呆毛微动效）
- 原生 HTML5 Canvas（纸张噪点与斜窗微尘光影）+ 纯手工 `1px` 单色细线符号（无第三方图标库）

---

## 本地启动与构建

```bash
npm install
npm run dev       # 本地开发：http://localhost:5173/
npm run build     # 生产构建（自动按 GitHub Pages 子路径 /ling-yuan-study/ 打包）
npm run preview   # 本地复现 GitHub Pages 子路径预览：http://localhost:4173/ling-yuan-study/
```

### 可选：接入真实对话 API

如需将「书桌工作台 → 优等生对话」接入后端接口，在根目录创建 `.env.local`：

```bash
VITE_LINGYUAN_API_URL=https://your-api-endpoint.example.com/lingyuan
```

---

## 目录结构

```text
ling-yuan-study/
├── .github/workflows/deploy.yml           # main 分支自动部署至 GitHub Pages
├── public/assets/                         # 仅含 5 份纯净白名单静态资源（约 864 KB）
│   ├── portraits/sunlit-study.webp
│   ├── avatars/avatar-main.webp
│   ├── avatars/favicon.png
│   └── reference/{turnaround-sheet,fullbody-ref}.webp
├── src/
│   ├── data/lingyuanData.ts               # 全站台词、色卡、锚点坐标与白名单素材映射
│   ├── styles/theme.css                   # 暖米纸张底色、1px 细线与竖排书签样式
│   ├── components/
│   │   ├── StudyAtmosphereCanvas.tsx      # 纸张噪点 + 午后斜窗光影与微尘 Canvas
│   │   ├── HairlineDecor.tsx              # 1px 呆毛微动效、菱形锚点与四角角标
│   │   ├── StudyTopBar.tsx                # 单行极简细线页眉
│   │   ├── StudyStage.tsx                 # 居中双线装裱画幅与悬停菱形锚点
│   │   ├── VerticalBookmarks.tsx          # 右侧纯文字竖排衬线纸质书签
│   │   ├── DialogueBar.tsx                # 极简绘本底部对话栏
│   │   ├── DeskDrawer.tsx                 # 「书桌工作台」三纸页签抽屉
│   │   ├── JournalDrawer.tsx              # 「画师约稿卡」对开精装手账弹层
│   │   ├── DiaryDrawer.tsx                # 「碎碎念」散文日记抽屉
│   │   └── SecretLetterModal.tsx          # 「珍珠发夹」对折信笺弹层
│   ├── App.tsx
│   └── main.tsx
├── ASSETS_GUIDE.md                        # 白名单素材清单、替换主视觉与微调锚点指南
└── vite.config.ts
```
