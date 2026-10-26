// One-shot helper: turns near-white pixels in the source logo transparent
// and writes the result to public/. Re-run if the source file changes.
//
//   node scripts/clean-logo-bg.mjs <input> <output>
//
// Defaults: ~/Downloads/Logo.png  →  public/logo.png

import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { globSync } from "node:fs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");

// Sharp is a build-time dep that pnpm hoists into the .pnpm store but doesn't
// symlink into top-level node_modules. Resolve it directly from the store so
// this one-shot script doesn't require a separate install.
const [sharpDir] = globSync(
  path.join(repoRoot, "node_modules/.pnpm/sharp@*/node_modules/sharp"),
);
if (!sharpDir) {
  throw new Error("sharp not found in node_modules/.pnpm — install deps first.");
}
const sharp = (await import(pathToFileURL(path.join(sharpDir, "lib/index.js")).href)).default;

const input = process.argv[2] ?? path.join(process.env.HOME ?? "", "Downloads", "Logo.png");
const output = process.argv[3] ?? path.join(repoRoot, "public", "logo.png");

const HARD_WHITE = 245; // pixels with min(rgb) above this become fully transparent
const SOFT_WHITE = 215; // pixels between SOFT and HARD get a linear alpha ramp (anti-aliased edges)

const { data, info } = await sharp(input)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const { width, height, channels } = info;
const out = Buffer.from(data);

for (let i = 0; i < out.length; i += channels) {
  const r = out[i];
  const g = out[i + 1];
  const b = out[i + 2];
  const minRGB = Math.min(r, g, b);

  if (minRGB >= HARD_WHITE) {
    out[i + 3] = 0;
  } else if (minRGB > SOFT_WHITE) {
    out[i + 3] = Math.round(((HARD_WHITE - minRGB) / (HARD_WHITE - SOFT_WHITE)) * 255);
  }
}

await sharp(out, { raw: { width, height, channels } })
  .png({ compressionLevel: 9 })
  .toFile(output);

console.log(`✓ wrote ${output} (${width}×${height})`);
