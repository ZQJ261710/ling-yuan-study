/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          base: '#FEFCE8',
          ground: '#FEFCE8',
          light: '#FFFDF5',
          sheet: '#FFFDF5',
          warm: '#F7F3E3',
          edge: '#E9E0C9',
          tint: '#F1EAD6',
          line: '#DDD2B8',
        },
        ink: {
          DEFAULT: '#1E293B',
          soft: '#28354B',
          muted: '#5B6779',
          faint: '#8D95A2',
        },
        nebula: {
          deep: '#6D28D9',
          bright: '#A855F7',
          wash: '#F3EEFC',
        },
        highlight: {
          sky: '#93C5FD',
          lavender: '#C4B5FD',
        },
        blush: {
          DEFAULT: '#FDA4AF',
          wash: '#FDF0EE',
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
    },
  },
  plugins: [],
};
