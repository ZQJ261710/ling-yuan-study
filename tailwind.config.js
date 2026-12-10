/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          base: '#FEFCE8',
          light: '#FFFDF5',
          warm: '#F7F3E3',
          edge: '#EAE0C8',
          wood: '#D9C5A3',
          bark: '#8C6D4F',
        },
        cardigan: {
          DEFAULT: '#1E293B',
          soft: '#28354B',
          muted: '#475569',
        },
        nebula: {
          deep: '#6D28D9',
          bright: '#A855F7',
          soft: '#EDE9FE',
        },
        highlight: {
          sky: '#93C5FD',
          lavender: '#C4B5FD',
        },
        blush: {
          DEFAULT: '#FDA4AF',
          soft: '#FFE4E6',
        },
        hair: {
          silver: '#F3F4F6',
          pearl: '#FFFFFF',
        },
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', '"Songti SC"', '"STSong"', 'Georgia', 'serif'],
        sans: ['"Noto Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
        hand: ['"Ma Shan Zheng"', '"Kaiti SC"', '"KaiTi"', '"Noto Serif SC"', 'cursive'],
      },
      boxShadow: {
        paper: '0 8px 24px -6px rgba(92, 68, 42, 0.12), 0 2px 6px -1px rgba(92, 68, 42, 0.06)',
        book: '0 18px 42px -12px rgba(78, 56, 36, 0.18), 0 4px 12px -2px rgba(78, 56, 36, 0.08)',
        polaroid: '0 10px 26px -6px rgba(82, 60, 38, 0.18), 0 3px 8px -2px rgba(82, 60, 38, 0.08)',
        note: '0 6px 16px -4px rgba(102, 76, 48, 0.16)',
        bookmark: '0 6px 14px -3px rgba(30, 41, 59, 0.22)',
      },
      borderRadius: {
        book: '1.5rem',
        card: '1.25rem',
      },
    },
  },
  plugins: [],
};
