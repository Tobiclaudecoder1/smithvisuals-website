// Erzeugt Favicons, App-Icons und das OG-Bild aus den Markendateien unter
// public/media/marke/.
//
//   node scripts/generate-favicons.mjs

import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";
import { globSync } from "node:fs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");

const [sharpDir] = globSync(
  path.join(repoRoot, "node_modules/.pnpm/sharp@*/node_modules/sharp"),
);
if (!sharpDir) {
  throw new Error("sharp not found in node_modules/.pnpm — run pnpm install first.");
}
const sharp = (await import(pathToFileURL(path.join(sharpDir, "lib/index.js")).href)).default;

// Quelle ist das Favicon der Marke (SV-Zeichen auf Schwarz, „Smith Visuals"
// darunter). Das OG-Bild setzt die Wortmarke auf das Air-to-Air-Foto.
const BRAND_DIR = path.join(repoRoot, "public/media/marke");
const MARK_SVG = await fs.readFile(path.join(BRAND_DIR, "Favicon.svg"));
const WORDMARK_SVG = await fs.readFile(path.join(BRAND_DIR, "wordmark-light.svg"));
const OG_PHOTO = path.join(repoRoot, "public/media/projekte/aat-flugschule/dsc00526.webp");

async function squareMark(size) {
  return sharp(MARK_SVG, { density: Math.max(72, Math.ceil((size / 512) * 72 * 4)) })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
}

function buildIco(pngs) {
  const count = pngs.length;
  const headerSize = 6 + 16 * count;
  const total = pngs.reduce((sum, { png }) => sum + png.length, headerSize);
  const ico = Buffer.alloc(total);

  ico.writeUInt16LE(0, 0);
  ico.writeUInt16LE(1, 2);
  ico.writeUInt16LE(count, 4);

  let offset = headerSize;
  for (let i = 0; i < count; i += 1) {
    const { png, size } = pngs[i];
    const entry = 6 + i * 16;
    ico.writeUInt8(size >= 256 ? 0 : size, entry + 0);
    ico.writeUInt8(size >= 256 ? 0 : size, entry + 1);
    ico.writeUInt8(0, entry + 2);
    ico.writeUInt8(0, entry + 3);
    ico.writeUInt16LE(1, entry + 4);
    ico.writeUInt16LE(32, entry + 6);
    ico.writeUInt32LE(png.length, entry + 8);
    ico.writeUInt32LE(offset, entry + 12);
    png.copy(ico, offset);
    offset += png.length;
  }
  return ico;
}

async function ogCard() {
  const width = 1200;
  const height = 630;
  const shade = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
       <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
         <stop offset="0" stop-color="#060709" stop-opacity="0.92"/>
         <stop offset="0.65" stop-color="#060709" stop-opacity="0.35"/>
         <stop offset="1" stop-color="#060709" stop-opacity="0.1"/>
       </linearGradient></defs>
       <rect width="100%" height="100%" fill="url(#g)"/>
     </svg>`,
  );
  const wordmark = await sharp(WORDMARK_SVG, { density: 144 }).resize({ width: 620 }).png().toBuffer();
  const wordmarkMeta = await sharp(wordmark).metadata();
  return sharp(OG_PHOTO)
    .resize(width, height, { fit: "cover", position: "centre" })
    .composite([
      { input: shade },
      { input: wordmark, left: 90, top: Math.round((height - (wordmarkMeta.height ?? 200)) / 2) },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
}

async function writeFile(relPath, buffer) {
  const full = path.join(repoRoot, relPath);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, buffer);
  console.log(`✓ ${relPath} (${buffer.length} bytes)`);
}

const [ico16, ico32, ico48, icon32, icon180, icon192, icon512, og] = await Promise.all([
  squareMark(16),
  squareMark(32),
  squareMark(48),
  squareMark(32),
  squareMark(180),
  squareMark(192),
  squareMark(512),
  ogCard(),
]);

await Promise.all([
  writeFile(
    "app/favicon.ico",
    buildIco([
      { png: ico16, size: 16 },
      { png: ico32, size: 32 },
      { png: ico48, size: 48 },
    ]),
  ),
  writeFile("app/icon.png", icon32),
  writeFile("app/apple-icon.png", icon180),
  writeFile("public/icon-192.png", icon192),
  writeFile("public/icon-512.png", icon512),
  writeFile("public/og-image.jpg", og),
]);

console.log("Done.");
