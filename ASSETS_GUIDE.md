# 零源策展特设站 · 资产与无痛换图指南（ASSETS_GUIDE）

## 一、首屏 3 张主画片无痛替换机制
所有首屏主画片均以独立静态文件存放在 `public/assets/plates/` 下（**绝不内联打包成 Base64**）：

| 场景 | 固定路径 | 推荐规格 | 融底处理 |
| --- | --- | --- | --- |
| 01 · 暖阳 | `public/assets/plates/plate-afternoon.png` | 4:5 竖幅 PNG，象牙白 `#FAF8F0` 底 | 白天自动 `multiply` 无界融底 + 柔边羽化 |
| 02 · 专注 | `public/assets/plates/plate-study.png` | 4:5 竖幅 PNG，象牙白 `#FAF8F0` 底 | 白天自动 `multiply` 无界融底 + 柔边羽化 |
| 03 · 台灯 | `public/assets/plates/plate-lamp.png` | 4:5 竖幅 PNG，淡靛蓝/夜色底 | 夜晚自动四周羽化融边 + 暖金台灯压光 |

### 换图与锚点微调步骤（零改造成本）
1. 直接用新成品图**同名覆盖** `public/assets/plates/` 中的 `plate-afternoon.png`、`plate-study.png` 或 `plate-lamp.png`。
2. 打开 `src/data/lingyuanData.ts`，定位 `HOME_PLATES`，按新画片构图微调 `hotspots` 下 `ahoge`（呆毛）、`hairpin`（珍珠发夹）、`bunny`（垂耳兔）的百分比坐标（`x`: 距左边缘 0~100，`y`: 距顶边缘 0~100）。
3. 执行 `npm run build` 并推送即可生效。

## 二、其余归档资产清单
- **头像与图标**：`public/assets/avatars/avatar-main.webp`、`public/assets/avatars/favicon.png`
- **画师约稿高清三视图**：`public/assets/reference/turnaround-sheet.webp`
- **02 GALLERY · 插画集（8 张，完整原比例无裁切）**：`public/assets/gallery/illustrations/01-*.webp` ~ `08-*.webp`
- **02 GALLERY · 贴纸本（13 张，独立分栏）**：`public/assets/gallery/stickers/01-*.webp` ~ `13-*.webp`
