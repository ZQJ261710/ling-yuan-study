import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * 双平台零 404 构建路径策略：
 * - GitHub Pages Actions 传入 `VITE_BASE_PATH=/ling-yuan-study/`，保持原仓库子路径完全不变；
 * - EdgeOne Pages / Cloudflare Pages / 本地 `npm run build && npm run preview` 默认使用相对路径 `./`，
 *   无论挂载在根路径 `/` 还是任意子路径下，所有 JS / CSS / WOFF2 / WebP 资源均零 404。
 */
export default defineConfig(({ command, isPreview }) => {
  const isDevServer = command === 'serve' && !isPreview;
  return {
    plugins: [react()],
    // 静态站点开发服务不对外提供 API 的数据库、密钥或虚拟环境。
    server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/backend/**'] } },
    base: isDevServer ? '/' : process.env.VITE_BASE_PATH || './',
  };
});
