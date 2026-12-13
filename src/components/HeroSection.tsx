import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  SUMMER_HERO_ASSETS,
  HERO_SCENES,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';
import type { CinemaGateStage } from './FullscreenEntryCurtain';
import { PureViewHairline } from './HairlineDecor';

interface HeroSectionProps {
  gateStage: CinemaGateStage;
  uiRevealed: boolean;
  timeOfDay: TimeOfDay;
  pureMode: boolean;
  onChangeMode: (mode: StudyMode) => void;
  onTogglePureMode: () => void;
  onScrollToStudy: () => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * 前景第 4 层柔焦透明水泡（呼应原画右下角光学虚化水泡，不同景深错落缓慢漂移）
 */
const FOREGROUND_BUBBLES = [
  { id: 'b1', left: '78%', top: '72%', size: 84, blur: 4, duration: '11s', delay: '0s', opacity: 0.72, desktopOnly: false },
  { id: 'b2', left: '64%', top: '30%', size: 36, blur: 2, duration: '13s', delay: '-3s', opacity: 0.62, desktopOnly: false },
  { id: 'b3', left: '6%', top: '16%', size: 44, blur: 3, duration: '14.5s', delay: '-5s', opacity: 0.56, desktopOnly: true },
  { id: 'b4', left: '88%', top: '20%', size: 28, blur: 1.5, duration: '12s', delay: '-2s', opacity: 0.65, desktopOnly: false },
  { id: 'b5', left: '49%', top: '78%', size: 52, blur: 3.5, duration: '15s', delay: '-6s', opacity: 0.48, desktopOnly: true },
];

/**
 * 星夜铁道（台灯模式）上空微星点
 */
const NIGHT_STARS = [
  { left: '8%', top: '12%', size: 2, dur: '3.4s', delay: '0s' },
  { left: '16%', top: '22%', size: 1.5, dur: '4.1s', delay: '-1.2s' },
  { left: '24%', top: '9%', size: 2.2, dur: '3.8s', delay: '-0.6s' },
  { left: '34%', top: '17%', size: 1.5, dur: '4.6s', delay: '-2.1s' },
  { left: '43%', top: '11%', size: 2, dur: '3.2s', delay: '-0.8s' },
  { left: '54%', top: '8%', size: 1.8, dur: '4.4s', delay: '-1.7s' },
  { left: '63%', top: '19%', size: 2.4, dur: '3.6s', delay: '-0.4s' },
  { left: '72%', top: '12%', size: 1.5, dur: '4.8s', delay: '-2.5s' },
  { left: '81%', top: '16%', size: 2, dur: '3.9s', delay: '-1.1s' },
  { left: '90%', top: '10%', size: 1.8, dur: '4.3s', delay: '-0.9s' },
  { left: '28%', top: '30%', size: 1.5, dur: '5.0s', delay: '-1.5s' },
  { left: '69%', top: '29%', size: 1.8, dur: '3.7s', delay: '-2.2s' },
  { left: '86%', top: '34%', size: 1.5, dur: '4.5s', delay: '-0.3s' },
  { left: '14%', top: '39%', size: 1.5, dur: '4.2s', delay: '-1.9s' },
];

/**
 * 视图 A「日常陪伴」· 00 HERO 满屏 4 层裸眼 3D 盛夏铁道舞台 + Sticky 210dvh 滚轮搓镜头
 * - Layer 1 (z-1)：背景铁道 bg.webp（scale 1.08 → 1.18 推镜，鼠标视差 ±10px）
 * - Layer 2 (z-2)：零源透明立绘 character.webp（6s ±3px 自然呼吸，鼠标视差 ±22px，底部安全出血防露边）
 * - Layer 3 (z-3)：青色发光标题 logo.webp（精准落位右下深蓝海面区，台灯模式反向提亮发光，视差 ±32px）
 * - Layer 4 (z-4)：前景柔焦光学水泡（鼠标视差 ±45px）
 * - 统一单 rAF 循环同步驱动 4 层鼠标阻尼视差 + 滚轮双向推镜，全 GPU transform/opacity 60fps
 */
export default function HeroSection({
  gateStage,
  uiRevealed,
  timeOfDay,
  pureMode,
  onChangeMode,
  onTogglePureMode,
  onScrollToStudy,
}: HeroSectionProps) {
  const trackRef = useRef<HTMLElement>(null);
  const bgLayerRef = useRef<HTMLDivElement>(null);
  const charLayerRef = useRef<HTMLDivElement>(null);
  const logoLayerRef = useRef<HTMLDivElement>(null);
  const bubblesLayerRef = useRef<HTMLDivElement>(null);
  const hudDockRef = useRef<HTMLDivElement>(null);

  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const scrollProgressRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const parallaxActiveRef = useRef(gateStage === 'done');
  parallaxActiveRef.current = gateStage === 'done';
  const reducedMotion = useReducedMotion();

  const isGateActive = gateStage !== 'done';
  const inApertureFrame =
    gateStage === 'slit' || gateStage === 'frame' || gateStage === 'exiting-text';
  const showArtworkOnly = !uiRevealed || pureMode;
  // 画窗内只保留原画，扩幕时再接入当前时段的光影。
  const lighting = inApertureFrame ? 'day' : timeOfDay;
  const scene = HERO_SCENES[timeOfDay];

  // 统一 rAF 引擎：平滑融合桌面端 4 层鼠标裸眼 3D 视差 + Sticky 滚轮双向推镜头
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia?.('(pointer: fine) and (hover: hover)').matches ?? false;
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const readScrollProgress = () => {
      const track = trackRef.current;
      if (!track) return 0;
      const maxScroll = track.offsetHeight - window.innerHeight;
      if (maxScroll <= 16) return 0;
      const rect = track.getBoundingClientRect();
      return Math.max(0, Math.min(1, -rect.top / maxScroll));
    };

    const applyTransforms = () => {
      const p = prefersReduced ? 0 : scrollProgressRef.current;
      const mx = finePointer && !prefersReduced ? pointerCurrentRef.current.x : 0;
      const my = finePointer && !prefersReduced ? pointerCurrentRef.current.y : 0;

      // Layer 1: 背景铁道（scale 1.08 → 1.18，视差 ±10px）
      if (bgLayerRef.current) {
        const bgScale = 1.08 + p * 0.1;
        const bgX = -mx * 10;
        const bgY = -my * 6 - p * 14;
        bgLayerRef.current.style.transform = `translate3d(${bgX.toFixed(2)}px, ${bgY.toFixed(2)}px, 0) scale(${bgScale.toFixed(4)})`;
      }

      // Layer 2: 零源人物透明层（视差 ±22px，滚动微幅前推淡出）
      if (charLayerRef.current) {
        const charScale = 1 + p * 0.085;
        const charX = mx * 22;
        const charY = my * 11 - p * 34;
        const charOpacity = p <= 0.35 ? 1 : Math.max(0, 1 - (p - 0.35) / 0.62);
        charLayerRef.current.style.transform = `translate3d(${charX.toFixed(2)}px, ${charY.toFixed(2)}px, 0) scale(${charScale.toFixed(4)})`;
        charLayerRef.current.style.opacity = charOpacity.toFixed(3);
      }

      // Layer 3: 发光标题层（视差 ±32px，滚动稍快错位推升淡出）
      if (logoLayerRef.current) {
        const logoScale = 1 + p * 0.14;
        const logoX = mx * 32;
        const logoY = my * 16 - p * 60;
        const logoOpacity = p <= 0.18 ? 1 : Math.max(0, 1 - (p - 0.18) / 0.56);
        logoLayerRef.current.style.transform = `translate3d(${logoX.toFixed(2)}px, ${logoY.toFixed(2)}px, 0) scale(${logoScale.toFixed(4)})`;
        logoLayerRef.current.style.opacity = logoOpacity.toFixed(3);
      }

      // Layer 4: 前景柔焦水泡（视差 ±45px）
      if (bubblesLayerRef.current) {
        const bubX = mx * 45;
        const bubY = my * 26 - p * 84;
        const bubOpacity = Math.max(0, 1 - p * 1.45);
        bubblesLayerRef.current.style.transform = `translate3d(${bubX.toFixed(2)}px, ${bubY.toFixed(2)}px, 0)`;
        bubblesLayerRef.current.style.opacity = bubOpacity.toFixed(3);
      }

      // 底部双路径引导栏随推进平滑淡出
      if (hudDockRef.current) {
        const dockOpacity = Math.max(0, 1 - p * 2.1);
        hudDockRef.current.style.opacity = dockOpacity.toFixed(3);
        hudDockRef.current.style.visibility = dockOpacity > 0 ? 'visible' : 'hidden';
        hudDockRef.current.style.transform = `translate3d(0, ${(p * 24).toFixed(1)}px, 0)`;
      }
    };

    const tick = () => {
      const curr = pointerCurrentRef.current;
      const tgt = pointerTargetRef.current;
      curr.x += (tgt.x - curr.x) * 0.085;
      curr.y += (tgt.y - curr.y) * 0.085;

      const nextScroll = readScrollProgress();
      const scrollMoved = Math.abs(nextScroll - scrollProgressRef.current) > 0.0004;
      scrollProgressRef.current = nextScroll;

      applyTransforms();

      const pointerSettled = Math.abs(tgt.x - curr.x) < 0.0015 && Math.abs(tgt.y - curr.y) < 0.0015;
      if (!pointerSettled || scrollMoved) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        curr.x = tgt.x;
        curr.y = tgt.y;
        applyTransforms();
        rafRef.current = null;
      }
    };

    const wake = () => {
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    // 初始同步一次
    scrollProgressRef.current = readScrollProgress();
    applyTransforms();

    const onScroll = () => wake();
    const onResize = () => wake();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    const track = trackRef.current;
    const onMouseMove = (e: MouseEvent) => {
      if (!finePointer || prefersReduced || !parallaxActiveRef.current) return;
      const nx = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight - 0.5) * 2));
      pointerTargetRef.current.x = nx;
      pointerTargetRef.current.y = ny;
      wake();
    };
    const onMouseLeave = () => {
      if (!finePointer || prefersReduced) return;
      pointerTargetRef.current.x = 0;
      pointerTargetRef.current.y = 0;
      wake();
    };

    track?.addEventListener('mousemove', onMouseMove, { passive: true });
    track?.addEventListener('mouseleave', onMouseLeave);

    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      track?.removeEventListener('mousemove', onMouseMove);
      track?.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  // 三种光影氛围滤镜（静态 CSS 分档，鼠标视差与滚动时仅驱动 transform/opacity 保持 60fps）
  const bgFilter =
    lighting === 'night'
      ? 'brightness(0.53) contrast(1.12) saturate(0.95) hue-rotate(8deg)'
      : lighting === 'dusk'
        ? 'sepia(0.25) saturate(1.2) hue-rotate(-16deg) brightness(0.98) contrast(1.03)'
        : 'brightness(1) saturate(1.04) contrast(1.02)';

  const charFilter =
    lighting === 'night'
      ? 'brightness(0.8) contrast(1.05) saturate(0.94)'
      : lighting === 'dusk'
        ? 'sepia(0.18) saturate(1.18) hue-rotate(-14deg) brightness(0.96)'
        : 'none';

  const logoFilter =
    timeOfDay === 'night'
      ? 'brightness(1.24) contrast(1.06) drop-shadow(0 0 18px rgba(68, 236, 255, 0.88))'
      : timeOfDay === 'dusk'
        ? 'brightness(1.05) drop-shadow(0 0 14px rgba(255, 204, 152, 0.56))'
        : 'drop-shadow(0 0 12px rgba(56, 214, 255, 0.48))';

  // 开窗边距与海报共用 CSS 变量，结束后移除裁切。
  const apertureClipPath =
    gateStage === 'done'
      ? undefined
      : gateStage === 'slit'
        ? 'inset(42% var(--gate-side) 58% var(--gate-side))'
        : gateStage === 'expanding'
          ? 'inset(0% 0% 0% 0%)'
          : 'inset(var(--gate-top) var(--gate-side) var(--gate-bottom) var(--gate-side))';

  const apertureTransition = reducedMotion
    ? undefined
    : gateStage === 'frame' || gateStage === 'exiting-text'
      ? 'clip-path 900ms cubic-bezier(0.22, 1, 0.36, 1)'
      : gateStage === 'expanding'
        ? 'clip-path 820ms cubic-bezier(0.77, 0, 0.175, 1)'
        : undefined;

  return (
    <section
      id="section-top"
      ref={trackRef}
      className="relative h-[100dvh] w-full md:h-[210dvh]"
    >
      <div
        className="sticky top-0 h-[100dvh] w-full overflow-hidden"
        style={{ backgroundColor: isGateActive ? 'var(--gate-paper)' : '#061024' }}
      >
        {/* 宽银幕实时 clip-path 开窗容器（直接裁切真实 4 层盛夏铁道画布，零重复加载、零黑纱重影） */}
        <div
          data-cinema-aperture="true"
          data-framed={inApertureFrame || undefined}
          className="relative h-full w-full overflow-hidden bg-[#061024]"
          style={{
            clipPath: apertureClipPath,
            transition: apertureTransition,
            willChange: isGateActive ? 'clip-path' : undefined,
          }}
        >
          {/* Layer 1 (z-1)：背景盛夏海岸铁道 bg.webp */}
          <div className="summer-background pointer-events-none absolute inset-0 z-[1] origin-center will-change-transform">
            <div
              ref={bgLayerRef}
              data-hero-layer="bg"
              className="h-full w-full origin-center will-change-transform"
              style={{ transform: 'scale(1.08)' }}
            >
              <img
                src={SUMMER_HERO_ASSETS.bg}
                alt="盛夏蓝天积雨云下的海岸铁道平交道与蔚蓝海面"
                fetchPriority="high"
                decoding="async"
                className="h-full w-full select-none object-cover object-[30%_bottom] transition-[filter] duration-500 md:object-center"
                style={{ filter: bgFilter }}
                draggable={false}
              />
            </div>
          </div>

          {/* 光影氛围叠加：余晖通透橘粉晚霞洗色 / 台灯星夜深蓝微星 */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700 ${
              lighting === 'dusk' ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              background:
                'linear-gradient(150deg, rgba(255, 118, 68, 0.32) 0%, rgba(238, 108, 148, 0.24) 48%, rgba(44, 30, 88, 0.42) 100%)',
              mixBlendMode: 'overlay',
            }}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700 ${
              lighting === 'dusk' ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              background:
                'radial-gradient(64% 52% at 62% 28%, rgba(255, 178, 118, 0.28) 0%, rgba(212, 92, 134, 0.14) 52%, transparent 82%)',
            }}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700 ${
              lighting === 'night' ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              background:
                'radial-gradient(62% 55% at 72% 68%, rgba(36, 178, 224, 0.14) 0%, rgba(6, 14, 34, 0.42) 72%)',
            }}
          >
            {NIGHT_STARS.map((star, idx) => (
              <span
                key={idx}
                className="summer-star-twinkle absolute rounded-full bg-[#E8F4FF]"
                style={{
                  left: star.left,
                  top: star.top,
                  width: `${star.size}px`,
                  height: `${star.size}px`,
                  boxShadow: '0 0 6px rgba(178, 228, 255, 0.85)',
                  animationDuration: star.dur,
                  animationDelay: star.delay,
                }}
              />
            ))}
          </div>

          {/* 以眼睛的水平位置为缩放锚点，让人物在不同画幅中对齐。 */}
          <div className="summer-portrait pointer-events-none absolute inset-x-0 -bottom-[32px] z-[2]">
            <div
              ref={charLayerRef}
              data-hero-layer="character"
              className="h-full w-full origin-bottom will-change-transform"
            >
              <div className="summer-char-float h-full w-full relative">
                <img
                  src={SUMMER_HERO_ASSETS.character}
                  alt="风吹银发、怀抱米白垂耳兔的零源透明立绘"
                  fetchPriority="high"
                  decoding="async"
                  className="absolute h-full w-auto max-w-none select-none transition-[filter] duration-500"
                  style={{ filter: charFilter === 'none' ? undefined : charFilter }}
                  draggable={false}
                />
              </div>
            </div>
          </div>

          {/* Layer 3 (z-3)：青色流光发光标题 logo.webp（开窗阶段完全隐藏防双标题重影，扩幕尾声约 550ms 处轻柔显影落位） */}
          <motion.div
            data-hero-block="summer-logo"
            initial={false}
            animate={{
              opacity: showArtworkOnly ? 0 : 1,
              scale: showArtworkOnly ? 1.04 : 1,
              y: showArtworkOnly ? 12 : 0,
            }}
            transition={{ duration: reducedMotion ? 0 : 0.65, ease: EASE_OUT_EXPO }}
            className="summer-title pointer-events-none absolute z-[3] origin-center will-change-transform"
          >
            <div
              ref={logoLayerRef}
              data-hero-layer="logo"
              className="relative origin-center will-change-transform"
            >
              {/* 极轻局部深蓝海面对比托底，确保强光下 LING YUAN 依然锐利清晰 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 -inset-y-4 -z-10"
                style={{
                  background:
                    timeOfDay === 'night'
                      ? 'radial-gradient(64% 58% at 50% 52%, rgba(16, 128, 176, 0.28) 0%, transparent 74%)'
                      : 'radial-gradient(66% 58% at 50% 52%, rgba(6, 22, 54, 0.34) 0%, transparent 74%)',
                }}
              />
              <img
                src={SUMMER_HERO_ASSETS.logo}
                alt="LING YUAN 00 SUMMER MV 发光标题"
                fetchPriority="high"
                decoding="async"
                className="summer-logo-breathe h-auto w-full select-none object-contain"
                style={{ filter: logoFilter }}
                draggable={false}
              />
            </div>
          </motion.div>

          {/* Layer 4 (z-4)：前景柔焦透明水泡（纯渐变柔边零实时 blur 滤镜，扩幕完成后轻柔浮现） */}
          <div
            className={`pointer-events-none absolute inset-0 z-[4] transition-opacity duration-700 ${
              showArtworkOnly ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <div
              ref={bubblesLayerRef}
              data-hero-layer="bubbles"
              aria-hidden="true"
              className="h-full w-full will-change-transform"
            >
              {FOREGROUND_BUBBLES.map((b) => (
                <span
                  key={b.id}
                  className={`summer-bubble-drift absolute rounded-full ${b.desktopOnly ? 'hidden md:block' : ''}`}
                  style={{
                    left: b.left,
                    top: b.top,
                    width: `${b.size}px`,
                    height: `${b.size}px`,
                    opacity: timeOfDay === 'night' ? b.opacity * 0.68 : b.opacity * 0.88,
                    animationDuration: b.duration,
                    animationDelay: b.delay,
                    background:
                      timeOfDay === 'dusk'
                        ? 'radial-gradient(circle at 32% 28%, rgba(255, 250, 240, 0.72) 0%, rgba(255, 198, 162, 0.28) 32%, rgba(126, 98, 188, 0.16) 56%, transparent 74%)'
                        : 'radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.78) 0%, rgba(128, 228, 255, 0.3) 34%, rgba(18, 72, 164, 0.18) 58%, transparent 74%)',
                  }}
                />
              ))}
            </div>
          </div>

          {/* 底部平滑暗幕托底渐变（仅扩幕接管后随行动栏一并显现，开窗阶段保持画面底部纯净） */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 z-[8] h-64 transition-opacity duration-500 ${
              showArtworkOnly ? 'opacity-0' : 'opacity-100'
            }`}
            style={{
              background:
                'linear-gradient(to top, rgba(6, 11, 24, 0.82), rgba(6, 11, 24, 0.52) 38%, transparent)',
            }}
          />

          {/* 外层控制开场与纯净态，内层 ref 负责滚动淡出。 */}
          <div
            {...(showArtworkOnly ? { inert: '' } : {})}
            className={`absolute inset-x-0 bottom-0 z-[10] transition-opacity duration-500 ${
              showArtworkOnly ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            <div
              ref={hudDockRef}
              className="summer-dock"
            >
              <div data-hero-block="hero-meta" className="summer-caption">
                <span className="font-mono">{scene.code}</span>
                <p className="font-mincho">{scene.desc}</p>
              </div>
              <div data-hero-block="cta-row" className="summer-actions font-mincho">
                <button type="button" onClick={onScrollToStudy}>
                  <span>档案与画册</span>
                  <svg width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="currentColor" aria-hidden="true">
                    <path d="M8 0v17M1 10l7 7 7-7" />
                  </svg>
                </button>
                <button type="button" onClick={() => onChangeMode('scholar')}>
                  <span>伴学番茄钟</span>
                  <svg width="17" height="16" viewBox="0 0 17 16" fill="none" stroke="currentColor" aria-hidden="true">
                    <path d="M0 8h16M9 1l7 7-7 7" />
                  </svg>
                </button>
                <button type="button" onClick={onTogglePureMode} aria-pressed={pureMode}
                  aria-label="切换纯净观画模式" title="纯净观画">
                  <PureViewHairline className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>

          {/* 纯净视图退出按钮（仅开启纯净观画时右下浮现） */}
          {pureMode && uiRevealed && (
            <button
              type="button"
              onClick={onTogglePureMode}
              className="absolute bottom-5 right-6 z-20 border border-[#FAF8F0]/55 bg-[#081326]/75 px-4 py-2 font-mincho text-[13px] tracking-[0.14em] text-[#FAF8F0] transition-colors hover:bg-[#FAF8F0] hover:text-[#081326]"
            >
              退出纯净观画
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
