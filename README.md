# 零源的暖阳书房 · Ling Yuan Study

原创角色（OC）女儿 **“零源（Ling Yuan）”** 的个人主题网站，整体构图为**“摆在深胡桃木书桌上的实体精装绘本手账”**——桌面端固定 `100dvh` 居中摊开实体精装书，以 5 枚竖排衬线纸质书签丝滑翻页，兼具治愈陪伴感、画师约稿实用性与全量作品收藏。

- **GitHub Pages 在线预览**：https://zqj261710.github.io/ling-yuan-study/
- **公开仓库地址**：https://github.com/ZQJ261710/ling-yuan-study

---

## 核心特色

1. **深胡桃木书桌上的实体精装书装帧**
   - 深色胡桃木书桌底层、深藏青精装书壳、左右与底边多层纸页叠厚感、立体 3D 书脊折痕与自然垂落微摆的深藏青天鹅绒丝带书签。
   - 右侧 5 枚纯文字竖排衬线纸质书签（无图标）：**`暖阳书房` / `画册` / `书桌工作台` / `画师约稿卡` / `碎碎念`**，点击触发克制丝滑的实体纸页翻动过渡。
2. **三态真实光学环境光影（告别全屏发黄滤镜）**
   - **午后**：斜切书页的柔和窗格光束与暖金色飘浮微尘。
   - **余晖**：琥珀金过渡到极淡薰衣草紫的斜阳漫射光。
   - **台灯**：外围桌面真实暗沉入夜，右上方洒下集中而柔和的径向暖黄台灯光晕，并自动联动 `03 · 台灯` 夜景画片。
3. **五大实体跨页功能**
   - **跨页 1 · `暖阳书房`**：3 张统一清透日系轻小说画风的 4:5 专属书房画片（`01 暖阳` / `02 专注` / `03 台灯`）+ 悬停菱形彩蛋锚点 + 实时四档作息 + **Web Audio API 纯代码合成细雨/微风白噪音** + `热可可 / 草莓蛋糕 / 轻拍垂耳兔 / 摸摸呆毛` 书桌互动 + 14 道「源源的每日一题」 + 带日期邮戳同步至「碎碎念」的「给书房留一张纸条」。
   - **跨页 2 · `画册`**：左页卡纸与复古相角原比例展台（`object-contain`、全屏键盘 Lightbox、保存原图），右页独立分栏收纳全量 8 张原构图 `插画集` 与 13 张 `贴纸本`（与首页彻底隔离）。
   - **跨页 3 · `书桌工作台`**：左页 `localStorage` 持久化待办与归档模板；右页优等生严谨对话便签框（含“呆毛耷拉诚实认怂”机制与外部 `VITE_LINGYUAN_API_URL` 接入位点）。
   - **跨页 4 · `画师约稿卡`**：左页高清三视图全屏放大与外观比例清单；右页 5 组一键吸色卡、手写避雷便签及一键复制完整 **System Prompt**。
   - **跨页 5 · `碎碎念`**：自动合并零源日常日记与从首页投递的带邮戳「爸爸的纸条」，支持 5 档极简细线筛选。

---

## 本地启动与构建

```bash
npm install
npm run dev       # 本地开发热更新：http://localhost:5173/
npm run build     # 生产构建（自动按 GitHub Pages 子路径 /ling-yuan-study/ 打包）
npm run preview   # 本地复现 GitHub Pages 子路径预览：http://localhost:4173/ling-yuan-study/
```

### 可选：接入外部对话 API

在根目录新建 `.env.local`：

```bash
VITE_LINGYUAN_API_URL=https://your-api-endpoint.example.com/lingyuan
```

---

## 目录结构

```text
ling-yuan-study/
├── .github/workflows/deploy.yml              # main 分支自动部署 GitHub Pages
├── public/assets/                            # 27 份优化 WebP/PNG 静态资源（约 4.62 MB）
│   ├── plates/{plate-afternoon,plate-study,plate-lamp}.webp
│   ├── avatars/{avatar-main.webp,favicon.png}
│   ├── reference/turnaround-sheet.webp
│   └── gallery/{illustrations,stickers}/*.webp
├── src/
│   ├── data/lingyuanData.ts                  # 全站文案、画片锚点、每日一题、色卡、System Prompt 与画册映射
│   ├── utils/studyAudio.ts                   # Web Audio API 窗外细雨/午后微风纯代码白噪音合成
│   ├── styles/theme.css                      # 深胡桃木桌、精装书多层纸边、书脊、丝带与棉纸肌理
│   ├── components/
│   │   ├── HardcoverBookShell.tsx            # 实体精装书装帧、单行顶栏、5 枚竖排书签与翻书动效
│   │   ├── StudyAtmosphereCanvas.tsx         # 午后窗格微尘 / 余晖漫射 / 入夜径向台灯光晕 Canvas
│   │   ├── HairlineDecor.tsx                 # 1px 呆毛微动效、菱形锚点、声纹细线与复古相角
│   │   ├── StudyHomeSpread.tsx               # 跨页 1：暖阳书房
│   │   ├── GallerySpread.tsx                 # 跨页 2：画册（插画集 / 贴纸本 + Lightbox）
│   │   ├── WorkDeskSpread.tsx                # 跨页 3：书桌工作台
│   │   ├── CommissionSpread.tsx              # 跨页 4：画师约稿卡
│   │   ├── DiarySpread.tsx                   # 跨页 5：碎碎念（含爸爸的纸条邮戳联动）
│   │   └── SecretLetterModal.tsx             # 珍珠发夹对折信笺弹层
│   ├── App.tsx
│   └── main.tsx
├── ASSETS_GUIDE.md                           # 替换首页 3 张画片、微调锚点与向画册追加新约稿指南
└── vite.config.ts
```
