# 零源白名单素材指南（ASSETS_GUIDE）

为保持暖阳书房画风纯粹统一，本项目严格执行**素材白名单机制**（所有原始未压缩稿均安全保留在原素材目录，仓库内仅存放经高质量 WebP 优化的 5 份文件，总计约 `864 KB`）。

---

## 一、当前白名单素材清单

| 仓库路径 | 原始来源 | 规格与用途 |
| :--- | :--- | :--- |
| `public/assets/portraits/sunlit-study.webp` | `零源_立绘_手绘设计版.png`（纯净裁去右侧海报大字与棱镜角） | `1128×1152` 首页暖阳书房唯一主视觉 |
| `public/assets/avatars/avatar-main.webp` | `ChatGPT 图像 2026年12月1日 03_38_11.png` | `512×512` 底部对话栏唯一方框头像 |
| `public/assets/avatars/favicon.png` | `ChatGPT 图像 2026年12月1日 03_38_11.png` | `128×128` 浏览器标签页图标 |
| `public/assets/reference/turnaround-sheet.webp` | `零源三视图.png` | `1536×1024`（高质量 Q96）仅在「画师约稿卡」抽屉内展示与放大 |
| `public/assets/reference/fullbody-ref.webp` | `零源_立绘_手绘风格.png` | `1024×1536` 仅在「画师约稿卡」抽屉内作为全身比例参考 |

---

## 二、后续替换全新无字暖阳书房主图

如果你之后绘制或约到了全新的**无文字暖阳书房立绘**（或透明底 PNG）：

1. 将优化后的图片覆盖放入 `public/assets/portraits/sunlit-study.webp`（或在 `src/data/lingyuanData.ts` 的 `WHITELIST_ASSETS.heroPortrait` 中修改文件名）。
2. 如新图长宽比改变，顺手调整 `src/components/StudyStage.tsx` 中主画框容器的 `aspect-[...]` 类名（保证完整显示、不拉伸变形、不裁切头部与呆毛）。
3. 在 `src/data/lingyuanData.ts` 中微调 `HERO_HOTSPOTS` 三个极简菱形锚点的百分比坐标（`x` / `y` 范围 `0`～`100`）：

```ts
export const HERO_HOTSPOTS: Record<EasterEggKey, HotspotCoordinate> = {
  ahoge: { x: 32, y: 7.5, label: '呆毛' },
  hairpin: { x: 56.5, y: 13.5, label: '珍珠发夹' },
  bunny: { x: 74, y: 61, label: '垂耳兔' },
};
```

---

## 三、视觉与素材边界约定

- 首页主视觉始终克制保持 **1 张**（至多 2 张双模式差分），避免画风割裂。
- 表情包梗图、海滨铁道等与书房氛围无关的杂图不纳入本仓库。
- 禁止用 SVG/代码硬画人物、垂耳兔或书架等复杂插画；如需新增视觉内容，请直接替换高质量原画。
