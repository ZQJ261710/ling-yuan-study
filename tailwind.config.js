/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-elevated)',
        'paper-card': 'var(--bg-paper-card)',
        'paper-inset': 'var(--bg-paper-inset)',
        'mat-paper': 'var(--mat-paper)',
        ink: {
          DEFAULT: 'var(--ink-primary)',
          secondary: 'var(--ink-secondary)',
          muted: 'var(--ink-muted)',
          faint: 'var(--ink-faint)',
        },
        hairline: {
          DEFAULT: 'var(--line-hairline)',
          strong: 'var(--line-strong)',
        },
        cobalt: 'var(--accent-blue)',
        nebula: 'var(--accent-violet)',
        lampgold: 'var(--accent-gold)',
        blush: 'var(--accent-blush)',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', '"Shippori Mincho"', 'Georgia', 'serif'],
        mincho: ['"Shippori Mincho"', '"Noto Serif SC"', '"Songti SC"', 'serif'],
        serif: ['"Noto Serif SC"', '"Shippori Mincho"', '"Songti SC"', 'Georgia', 'serif'],
        sans: ['"Noto Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        hand: ['"Ma Shan Zheng"', '"Kaiti SC"', '"KaiTi"', '"Noto Serif SC"', 'cursive'],
      },
    },
  },
  plugins: [],
};
