# 零源素材整理与替换指南（ASSETS_GUIDE）

本仓库中的所有图片均已规范整理至 `public/assets/` 并转换为高质量 WebP（原目录的未压缩 PNG 原始稿均保持原位不受任何修改），所有路径在 `src/data/lingyuanData.ts` 中通过 `assetUrl()` 统一拼接，自动兼容本地开发与 GitHub Pages 子路径部署。

---

## 一、现有素材目录与映射清单

| 目录 | 文件 | 用途 |
| :--- | :--- | :--- |
| `public/assets/portraits/` | `sunlit-study-companion.webp` | 首页「日常陪伴模式」主立绘 + 拍立得画廊 |
| `public/assets/portraits/` | `sunlit-library-scholar.webp` | 首页「小小优等生模式」主立绘 + 拍立得画廊 |
| `public/assets/portraits/` | `seaside-fullbody.webp` | 画师约稿手账全身穿搭参考 + 拍立得画廊 |
| `public/assets/portraits/` | `pastel-journal-chibi.webp` | 首页档案卡配图 + 拍立得画廊 |
| `public/assets/portraits/` | `sky-colonnade.webp` / `sunlit-daydream.webp` / `sky-platform-clean.webp` / `summer-railway-mv.webp` | 拍立得画廊收藏立绘 |
| `public/assets/reference/` | `turnaround-sheet.webp` | 画师约稿手账官方三视图（支持点击放大） |
| `public/assets/avatars/` | `avatar-main.webp` / `avatar-closeup.webp` / `favicon.png` | 导航栏头像、对话便签头像与网页图标 |
| `public/assets/stickers/` | `01-not-bro.webp` ～ `13-gugu-gaga.webp` | 互动气泡贴纸、诚实认怂反馈、日记配图与画廊表情包分类 |

---

## 二、如何新增约稿图片到拍立得画廊

1. 将新图放入 `public/assets/portraits/`（建议使用英文与短横线命名，如 `autumn-tea-party.webp`，避免 URL 编码问题；推荐 WebP 质量 88～92，宽度不超过 2048px）。
2. 打开 `src/data/lingyuanData.ts`，在 `GALLERY_ITEMS` 数组中追加一项：

```ts
{
  id: 'gal-autumn-tea',
  title: '秋日午茶时光',
  category: 'illustrations', // 'illustrations' | 'reference' | 'stickers'
  src: assetUrl('assets/portraits/autumn-tea-party.webp'),
  aspect: 'landscape',       // 横图填 'landscape'，竖图填 'portrait'，方图填 'square'
  artist: '画师署名',
  date: '2026.12.20',
  story: '一句话小故事……',
  tapeClass: 'washi-cream',  // 'washi-cream' | 'washi-sky' | 'washi-lavender' | 'washi-blush'
  tiltClass: '-rotate-1',
}
```

3. 画面会自动采用对应画幅比例与 `object-contain` 绘本画框，**不会拉伸变形或裁切人物头部与呆毛**。

---

## 三、如何替换主立绘并微调彩蛋锚点坐标

打开 `src/data/lingyuanData.ts` 中的 `MODE_PORTRAITS`：

```ts
companion: {
  src: assetUrl('assets/portraits/sunlit-study-companion.webp'),
  aspectClass: 'aspect-[16/9]',
  hotspots: {
    ahoge: { x: 18, y: 8 },     // 头顶大呆毛：距左侧 18%，距顶部 8%
    hairpin: { x: 32, y: 15 },  // 珍珠发夹：距左侧 32%，距顶部 15%
    bunny: { x: 42, y: 62 },    // 米白垂耳兔：距左侧 42%，距顶部 62%
  },
}
```

- 替换主图后，只需按新图比例微调 `x`、`y`（范围 `0`～`100`），即可让三个互动锚点精准落在呆毛、发夹与垂耳兔上，同时避开五官。
- 如果想使用透明底 PNG 立绘，直接替换 `src` 即可，画框内侧底色为柔和暖纸色 `#F7F3E3`，会自动自然融入书房氛围。
