import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const originalsDir = path.join(root, 'assets', 'polar-originals');
const outDir = path.join(root, 'public', 'images', 'polar');
const ogDir = path.join(root, 'public', 'images', 'og');

fs.mkdirSync(originalsDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(ogDir, { recursive: true });

const scenes = [
  { name: 'polar-hero-desktop', widths: [1200, 1800], aspect: 3 / 1 },
  { name: 'polar-hero-mobile', widths: [640, 960], aspect: 4 / 5 },
  { name: 'polar-fox', widths: [640, 1024], aspect: null },
  { name: 'polar-observatory', widths: [640, 1200], aspect: null },
  { name: 'polar-laboratory', widths: [640, 1200], aspect: null },
  { name: 'polar-library', widths: [640, 1200], aspect: null },
  { name: 'polar-footer', widths: [1200, 1800], aspect: 3 / 1 },
];

const manifest = {};

function findOriginal(baseName) {
  for (const ext of ['.png', '.jpg', '.jpeg', '.webp']) {
    const p = path.join(originalsDir, `${baseName}${ext}`);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

for (const scene of scenes) {
  const srcPath = findOriginal(scene.name);
  if (!srcPath) {
    manifest[scene.name] = { available: false, reason: 'original-missing' };
    continue;
  }

  const meta = await sharp(srcPath).metadata();
  const srcWidth = meta.width || 1200;
  const srcHeight = meta.height || 800;

  let pipeline = sharp(srcPath);
  let effectiveW = srcWidth;
  let effectiveH = srcHeight;

  // Crop cleanly to target aspect ratio if needed without stretching or upscaling
  if (scene.aspect) {
    const targetH = Math.round(srcWidth / scene.aspect);
    if (targetH <= srcHeight) {
      const top = Math.round((srcHeight - targetH) / 2);
      pipeline = pipeline.extract({ left: 0, top, width: srcWidth, height: targetH });
      effectiveH = targetH;
    }
  }

  const variants = [];
  for (const w of scene.widths) {
    const targetW = Math.min(w, effectiveW);
    const targetH = Math.round((targetW / effectiveW) * effectiveH);
    const baseOut = path.join(outDir, `${scene.name}-${targetW}`);

    await pipeline.clone().resize(targetW, targetH).webp({ quality: 84 }).toFile(`${baseOut}.webp`);
    await pipeline.clone().resize(targetW, targetH).avif({ quality: 62 }).toFile(`${baseOut}.avif`);

    variants.push({
      width: targetW,
      height: targetH,
      webp: `/images/polar/${scene.name}-${targetW}.webp`,
      avif: `/images/polar/${scene.name}-${targetW}.avif`,
    });
  }

  manifest[scene.name] = {
    available: true,
    sourceWidth: srcWidth,
    sourceHeight: srcHeight,
    variants,
  };
}

// Generate brand icons & OG images using SVG + sharp
const faviconSvgPath = path.join(root, 'public', 'favicon.svg');
if (fs.existsSync(faviconSvgPath)) {
  const svgBuf = fs.readFileSync(faviconSvgPath);
  await sharp(svgBuf).resize(180, 180).png().toFile(path.join(root, 'public', 'apple-touch-icon.png'));
  await sharp(svgBuf).resize(32, 32).png().toFile(path.join(root, 'public', 'favicon.ico'));
}

// Generate og-home.webp and og-default.webp (1200x630)
const ogSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#070D16"/>
      <stop offset="55%" stop-color="#0B1422"/>
      <stop offset="100%" stop-color="#101E2D"/>
    </linearGradient>
    <radialGradient id="aurora" cx="0.72" cy="0.28" r="0.65">
      <stop offset="0%" stop-color="#50E3C2" stop-opacity="0.32"/>
      <stop offset="45%" stop-color="#79BEF5" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#070D16" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#aurora)"/>
  <circle cx="150" cy="180" r="46" stroke="#50E3C2" stroke-width="3" fill="none"/>
  <path d="M126 198 L142 164 L150 177 L162 154 L174 198 Z" fill="#101E2D" stroke="#50E3C2" stroke-width="2.5"/>
  <text x="104" y="300" fill="#F0F5FA" font-family="sans-serif" font-size="64" font-weight="700">影梯指南</text>
  <text x="104" y="366" fill="#50E3C2" font-family="sans-serif" font-size="32" font-weight="600">看清线路，选对梯子 · 2026–2027 机场选购指南</text>
  <text x="104" y="435" fill="#B5C6D5" font-family="sans-serif" font-size="24">套餐价格数据库 · 品牌评测 · 费用计算器 · 客户端教程</text>
  <text x="104" y="530" fill="#91A8BA" font-family="monospace" font-size="22">https://shadowguide.click/</text>
</svg>`;

await sharp(Buffer.from(ogSvg)).webp({ quality: 88 }).toFile(path.join(ogDir, 'og-home.webp'));
await sharp(Buffer.from(ogSvg)).webp({ quality: 88 }).toFile(path.join(ogDir, 'og-default.webp'));

fs.writeFileSync(
  path.join(root, 'src', 'data', 'polarManifest.json'),
  JSON.stringify(manifest, null, 2),
  'utf-8'
);

console.log('Polar assets build complete:', Object.keys(manifest).map((k) => `${k}:${manifest[k].available}`).join(', '));
