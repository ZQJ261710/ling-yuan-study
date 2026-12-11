# 零源素材分级整理与扩展指南（ASSETS_GUIDE）

本项目严格执行**三类素材物理隔离**（根目录 `C:\零源\` 原始文件原封不动；站内资源统一优化为高质量 WebP 存放在 `public/assets/`，总计 27 份文件约 `4.62 MB`）。

---

## 一、三类素材目录规范

| 分类 | 目录 | 说明 |
| :--- | :--- | :--- |
| **A. 首页专属主画片** | `public/assets/plates/` | `plate-afternoon.webp`（01 暖阳）、`plate-study.webp`（02 专注）、`plate-lamp.webp`（03 台灯），统一 4:5 竖幅（`1122×1402`）清透日系轻小说画风 |
| **B. 基础功能图** | `public/assets/avatars/`<br>`public/assets/reference/` | 对话方框头像 `avatar-main.webp`、标签页图标 `favicon.png`、高清晰度 Q96 官方三视图 `turnaround-sheet.webp` |
| **C. 全量画册收藏** | `public/assets/gallery/illustrations/`<br>`public/assets/gallery/stickers/` | 8 张完整原构图插画（绝不裁切）与 13 张 Q 版表情包（`01～12` + `咕咕嘎嘎`），严格仅在「画册」跨页展示，绝不混入首页 |

---

## 二、如何替换首页 3 张书房画片并校准锚点

1. 将新图转为 4:5 竖幅高质量 WebP（建议 `1120×1400` 左右，质量 90～92），覆盖 `public/assets/plates/` 中对应的 `plate-afternoon.webp`、`plate-study.webp` 或 `plate-lamp.webp`。
2. 打开 `src/data/lingyuanData.ts` 中的 `HOME_PLATES`，按新图中呆毛、左耳珍珠发夹、垂耳兔的实际位置调整百分比坐标（`x` / `y` 范围 `0`～`100`）：

```ts
afternoon: {
  src: assetUrl('assets/plates/plate-afternoon.webp'),
  hotspots: {
    ahoge: { x: 47, y: 8, label: '呆毛' },
    hairpin: { x: 63, y: 19, label: '珍珠发夹' },
    bunny: { x: 68, y: 60, label: '垂耳兔' },
  },
}
```

---

## 三、如何向「画册」追加新约稿或新贴纸

1. **追加新约稿插画**：将完整未裁切原图转为高质量 WebP（长边不超过 2048px，英文短横线命名）放入 `public/assets/gallery/illustrations/`，并在 `src/data/lingyuanData.ts` 的 `GALLERY_WORKS` 数组中追加一项（`tab: 'illustrations'`）：

```ts
{
  id: 'ill-09',
  title: '秋日午茶约稿',
  tab: 'illustrations',
  src: assetUrl('assets/gallery/illustrations/09-autumn-tea.webp'),
  downloadName: 'lingyuan-09-autumn-tea.webp',
  aspect: 'landscape', // 'landscape' | 'portrait' | 'square'
  credit: '画师署名',
  date: '2026.12.25',
  caption: '一句话纪念故事……',
}
```

2. **追加新 Q 版贴纸**：将方图放入 `public/assets/gallery/stickers/`，同样在 `GALLERY_WORKS` 中追加一项并设置 `tab: 'stickers'`、`aspect: 'square'` 即可。
3. 画册左页展台固定使用 `object-contain` 完整展示原比例，不会拉伸或裁切任何构图。
