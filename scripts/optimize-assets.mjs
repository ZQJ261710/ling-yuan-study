import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS_DIR = path.join(ROOT, 'public', 'assets');
sharp.cache(false);

function formatKB(bytes) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;
}

async function verifyAlphaClean(filePath) {
  const { data, info } = await sharp(filePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let transparent = 0;
  let semi = 0;
  let opaque = 0;
  const total = info.width * info.height;
  for (let i = 3; i < data.length; i += 4) {
    const a = data[i];
    if (a === 0) transparent++;
    else if (a < 250) semi++;
    else opaque++;
  }
  return {
    width: info.width,
    height: info.height,
    transparentPct: +((transparent / total) * 100).toFixed(1),
    semiPct: +((semi / total) * 100).toFixed(1),
    opaquePct: +((opaque / total) * 100).toFixed(1),
  };
}

async function optimizeImage({ srcPath, destPath, maxWidth, quality, alphaQuality = 92, keepPng = false, checkAlpha = false }) {
  const inputBuf = fs.readFileSync(srcPath);
  const beforeBytes = inputBuf.length;
  const meta = await sharp(inputBuf).metadata();
  const samePath = path.resolve(srcPath) === path.resolve(destPath);

  let pipeline = sharp(inputBuf).rotate();
  if (meta.width && meta.width > maxWidth) {
    pipeline = pipeline.resize({ width: maxWidth, withoutEnlargement: true, kernel: 'lanczos3' });
  }

  const outBuf = keepPng
    ? await pipeline.png({ compressionLevel: 9, palette: true, quality: 85 }).toBuffer()
    : await pipeline
        .webp({
          quality,
          alphaQuality,
          effort: 6,
          smartSubsample: true,
        })
        .toBuffer();

  const outMeta = await sharp(outBuf).metadata();
  let afterBytes = outBuf.length;

  // If replacing an existing webp of identical dimensions and new buffer ended up larger, keep original
  if (samePath && afterBytes >= beforeBytes && (meta.width ?? 0) <= maxWidth) {
    afterBytes = beforeBytes;
  } else {
    fs.writeFileSync(destPath, outBuf);
    if (!samePath && afterBytes > 512) {
      fs.unlinkSync(srcPath);
    }
  }

  const alphaInfo = checkAlpha ? await verifyAlphaClean(destPath) : null;
  return {
    relBefore: path.relative(ASSETS_DIR, srcPath).replace(/\\/g, '/'),
    relAfter: path.relative(ASSETS_DIR, destPath).replace(/\\/g, '/'),
    dimsBefore: `${meta.width}x${meta.height}`,
    dimsAfter: `${outMeta.width}x${outMeta.height}`,
    beforeBytes,
    afterBytes,
    alphaInfo,
  };
}

async function generateBakedPaperGrain() {
  const dir = path.join(ASSETS_DIR, 'textures');
  fs.mkdirSync(dir, { recursive: true });
  const size = 128;
  const buf = Buffer.alloc(size * size * 4);
  // Deterministic Mulberry32 PRNG for reproducible fine cotton-paper fiber grain
  let seed = 0x51a7f39b;
  const rand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < size * size; i++) {
    // Soft bell-curve monochrome fiber intensity (averaging neutral, subtle organic variation)
    const n = (rand() + rand() + rand()) / 3;
    const v = Math.max(0, Math.min(255, Math.round(n * 255)));
    const idx = i * 4;
    buf[idx] = v;
    buf[idx + 1] = v;
    buf[idx + 2] = v;
    buf[idx + 3] = 255;
  }
  const outPath = path.join(dir, 'paper-grain-128.webp');
  await sharp(buf, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 80, effort: 6 })
    .toFile(outPath);
  return { outPath, bytes: fs.statSync(outPath).size };
}

async function main() {
  const results = [];

  // 1. Hero Summer 3 Core Layers (max 1920px, Q85-86, crisp alpha)
  const heroDir = path.join(ASSETS_DIR, 'hero-summer');
  const heroJobs = [
    { base: 'bg', maxWidth: 1920, quality: 85, checkAlpha: false },
    { base: 'character', maxWidth: 1920, quality: 85, alphaQuality: 95, checkAlpha: true },
    { base: 'logo', maxWidth: 1280, quality: 85, alphaQuality: 85, checkAlpha: true },
  ];
  for (const job of heroJobs) {
    const candidates = [`${job.base}.png`, `${job.base}.jpg`, `${job.base}.jpeg`, `${job.base}.webp`];
    const found = candidates.map((f) => path.join(heroDir, f)).find((p) => fs.existsSync(p));
    if (!found) continue;
    const res = await optimizeImage({
      srcPath: found,
      destPath: path.join(heroDir, `${job.base}.webp`),
      maxWidth: job.maxWidth,
      quality: job.quality,
      alphaQuality: job.alphaQuality ?? 92,
      checkAlpha: job.checkAlpha,
    });
    results.push({ group: 'hero', ...res });
  }

  // 2. Plates (max 1440px, Q82)
  const platesDir = path.join(ASSETS_DIR, 'plates');
  if (fs.existsSync(platesDir)) {
    for (const file of fs.readdirSync(platesDir)) {
      if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
      const srcPath = path.join(platesDir, file);
      const base = file.replace(/\.(png|jpe?g|webp)$/i, '');
      const res = await optimizeImage({
        srcPath,
        destPath: path.join(platesDir, `${base}.webp`),
        maxWidth: 1440,
        quality: 82,
      });
      results.push({ group: 'plates', ...res });
    }
  }

  // 3. Gallery Illustrations (max 1440px, Q81)
  const illDir = path.join(ASSETS_DIR, 'gallery', 'illustrations');
  if (fs.existsSync(illDir)) {
    for (const file of fs.readdirSync(illDir)) {
      if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
      const srcPath = path.join(illDir, file);
      const base = file.replace(/\.(png|jpe?g|webp)$/i, '');
      const res = await optimizeImage({
        srcPath,
        destPath: path.join(illDir, `${base}.webp`),
        maxWidth: 1440,
        quality: 81,
      });
      results.push({ group: 'illustrations', ...res });
    }
  }

  // 4. Gallery Stickers (max 720px, Q81)
  const stkDir = path.join(ASSETS_DIR, 'gallery', 'stickers');
  if (fs.existsSync(stkDir)) {
    for (const file of fs.readdirSync(stkDir)) {
      if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
      const srcPath = path.join(stkDir, file);
      const base = file.replace(/\.(png|jpe?g|webp)$/i, '');
      const res = await optimizeImage({
        srcPath,
        destPath: path.join(stkDir, `${base}.webp`),
        maxWidth: 720,
        quality: 81,
      });
      results.push({ group: 'stickers', ...res });
    }
  }

  // 5. Reference & Avatars
  const refFile = path.join(ASSETS_DIR, 'reference', 'turnaround-sheet.webp');
  if (fs.existsSync(refFile)) {
    const res = await optimizeImage({
      srcPath: refFile,
      destPath: refFile,
      maxWidth: 1440,
      quality: 84,
    });
    results.push({ group: 'reference', ...res });
  }

  const avatarMain = path.join(ASSETS_DIR, 'avatars', 'avatar-main.webp');
  if (fs.existsSync(avatarMain)) {
    const res = await optimizeImage({
      srcPath: avatarMain,
      destPath: avatarMain,
      maxWidth: 360,
      quality: 82,
    });
    results.push({ group: 'avatars', ...res });
  }

  const favicon = path.join(ASSETS_DIR, 'avatars', 'favicon.png');
  if (fs.existsSync(favicon)) {
    const res = await optimizeImage({
      srcPath: favicon,
      destPath: favicon,
      maxWidth: 128,
      quality: 85,
      keepPng: true,
    });
    results.push({ group: 'avatars', ...res });
  }

  // 6. Generate 128x128 baked paper grain tile
  const grain = await generateBakedPaperGrain();

  // Print clean summary table
  console.log('\n=== ASSET OPTIMIZATION REPORT ===');
  let totalBefore = 0;
  let totalAfter = 0;
  let heroBefore = 0;
  let heroAfter = 0;

  for (const r of results) {
    totalBefore += r.beforeBytes;
    totalAfter += r.afterBytes;
    if (r.group === 'hero') {
      heroBefore += r.beforeBytes;
      heroAfter += r.afterBytes;
    }
    const pct = r.beforeBytes > 0 ? (((r.beforeBytes - r.afterBytes) / r.beforeBytes) * 100).toFixed(1) : '0.0';
    const alphaStr = r.alphaInfo
      ? ` | alpha0=${r.alphaInfo.transparentPct}% semi=${r.alphaInfo.semiPct}%`
      : '';
    console.log(
      `${r.relAfter.padEnd(44)} ${r.dimsBefore.padEnd(10)} -> ${r.dimsAfter.padEnd(10)} | ${formatKB(r.beforeBytes).padStart(8)} -> ${formatKB(r.afterBytes).padStart(8)} (-${pct}%)${alphaStr}`
    );
  }

  console.log('----------------------------------------------------------------------------------------------------');
  console.log(
    `HERO 3-LAYER SUBTOTAL: ${formatKB(heroBefore)} -> ${formatKB(heroAfter)} (-${(((heroBefore - heroAfter) / heroBefore) * 100).toFixed(1)}%)`
  );
  console.log(
    `ALL ASSETS TOTAL:      ${formatKB(totalBefore)} -> ${formatKB(totalAfter)} (-${(((totalBefore - totalAfter) / totalBefore) * 100).toFixed(1)}%)`
  );
  console.log(`BAKED PAPER GRAIN:     textures/paper-grain-128.webp (${formatKB(grain.bytes)})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
