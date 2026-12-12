# L I N G  Y U A N — 零源 · 暖阳书房策展特设站

原创角色（OC）女儿 **“零源（Ling Yuan）”** 的个人现代日系策展特设站，融合日系画集平面排版、建筑细线构成、昼夜极性反转与无界印刷纸面质感，以纵向六大策展章节承载日常陪伴、全量画册与画师约稿设定档案。

- **GitHub Pages 在线预览**：https://zqj261710.github.io/ling-yuan-study/
- **公开仓库地址**：https://github.com/ZQJ261710/ling-yuan-study

---

## 核心特性

1. **昼夜极性反转与全站印刷感后处理**
   - **午后 / 余晖**：高明度象牙白美术纸底（`#FAF8F0`）、深藏青墨线（`#101828`）、矢车菊蓝（`#4F75C2`）与星云紫（`#7C5CBF`）强调色；余晖仅在边角叠加极克制晴空紫与暖霞微光。
   - **台灯夜晚模式**：整站平滑反转为午夜靛蓝黑（`#0B1120`）与象牙银白细线，首屏上方/右侧投下自然衰减的局部暖金台灯聚光晕，并联动切至 `plate-lamp.png`。
   - **统一美术纸噪点与无界融底**：全站覆盖极轻 `SVG feTurbulence` 纸面纤维噪点；首屏主画片去厚白框，白天 `multiply` 融底、夜晚四周羽化压光。
2. **开屏仪式、墨点光标、无底框悬浮顶栏与全屏反色 `MENU`**
   - 约 1 秒细线开屏幕布与首屏文字清晰浮现（`blur(4px) → 0`）；桌面精细指针设备启用阻尼墨点光标（悬停可交互元素平滑旋转化作星云紫菱形星芒）。
   - 无底框极简悬浮顶栏整合双模式切换、三态光影、原生 Web Audio 细雨/微风白噪音（配 3 根跳动声纹细线）与全屏反色 `MENU` 目录索引。
3. **纵向策展六大章节（`00 HERO` ~ `05 NOTES`）**
   - **`00 HERO`**：打散巨型英文排版骨架、建筑细参考线与四角十字准星、花谱风纵排明朝时令短句、轻视差破框主画片（含 3 枚悬停菱形锚点与纯净模式）、底部 28px 无间断状态跑马灯。
   - **`01 STUDY`**：无边界对话与 4 项书桌互动、14 题「源源的每日一题」、信纸横线「给书房留一张纸条」（自动盖邮戳持久化并同步至 `05 NOTES`）。
   - **`02 GALLERY`**：`1px` 细线分栏严格隔离 `插画集`（8 张完整原比例）与 `贴纸本`（13 张），支持深色键盘 Lightbox 与原图下载。
   - **`03 WORKBENCH`**：`localStorage` 持久化待办清单、3 套归档模板一键复制，以及支持 `VITE_LINGYUAN_API_URL` 接入与“诚实认怂”机制的小小优等生工作台。
   - **`04 REFERENCE`**：高清三视图全屏放大、外观比例清单、5 组一键复制 Hex 色卡、画师避雷便签与完整 System Prompt 一键复制。
   - **`05 NOTES`**：杂志编年体极细横线列表，支持 5 类筛选并自动汇入带邮戳的爸爸纸条。

---

## 本地启动与无痛换图

```bash
npm install
npm run dev       # 本地开发：http://localhost:5173/
npm run build     # 生产构建（自动按 /ling-yuan-study/ 子路径打包）
npm run preview   # 本地复现 GitHub Pages 预览：http://localhost:4173/ling-yuan-study/
```

首屏 3 张主画片直接存放在 `public/assets/plates/`（`plate-afternoon.png`、`plate-study.png`、`plate-lamp.png`），不内联打包；后续同名覆盖换图并微调 `src/data/lingyuanData.ts` 内 `HOME_PLATES.*.hotspots` 百分比坐标即可。详见 [ASSETS_GUIDE.md](./ASSETS_GUIDE.md)。
