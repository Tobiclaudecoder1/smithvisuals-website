/**
 * Client-side QR rendering & export helpers.
 *
 * Produces downloadable blobs in several formats without any extra npm
 * dependencies — the GIF, ZIP and PDF encoders below are small, self-contained
 * implementations so the project's install/build step stays unchanged.
 *
 * All functions run in the browser (they use <canvas>, Blob, TextEncoder).
 */
import QRCode from "qrcode";
import type { QrErrorCorrection } from "./types";

export type QrRenderOptions = {
  value: string;
  fgColor?: string;
  bgColor?: string;
  margin?: number;
  errorCorrection?: QrErrorCorrection;
};

export type QrFormat = "png" | "jpeg" | "webp" | "svg" | "gif" | "pdf";

export const QR_FORMAT_LABELS: Record<QrFormat, string> = {
  png: "PNG (Bild)",
  svg: "SVG (Vektor)",
  pdf: "PDF (Druck)",
  jpeg: "JPEG",
  webp: "WEBP",
  gif: "GIF",
};

/** Order shown in the download menu. */
export const QR_FORMAT_ORDER: QrFormat[] = ["png", "svg", "pdf", "jpeg", "webp", "gif"];

const FG = "#000000";
const BG = "#FFFFFF";
const MARGIN = 2;
const EC: QrErrorCorrection = "M";

// ─────────────────────────────────────────────────────────────────────────────
// Low-level matrix helpers
// ─────────────────────────────────────────────────────────────────────────────

type Matrix = { size: number; data: Uint8Array };

/** Raw QR module matrix (no quiet zone). data[i] === 1 → dark module. */
function qrMatrix(opts: QrRenderOptions): Matrix {
  const qr = QRCode.create(opts.value, {
    errorCorrectionLevel: opts.errorCorrection ?? EC,
  });
  return { size: qr.modules.size, data: qr.modules.data as unknown as Uint8Array };
}

/** Matrix expanded with a quiet-zone margin. idx[i] === 1 → dark. */
function paddedIndices(m: Matrix, margin: number): { dim: number; idx: Uint8Array } {
  const dim = m.size + margin * 2;
  const idx = new Uint8Array(dim * dim);
  for (let y = 0; y < m.size; y++) {
    for (let x = 0; x < m.size; x++) {
      if (m.data[y * m.size + x]) idx[(y + margin) * dim + (x + margin)] = 1;
    }
  }
  return { dim, idx };
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(v.padEnd(6, "0").slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// A growable byte buffer (avoids per-byte array overhead / spread-arg blowups).
class ByteSink {
  private buf = new Uint8Array(1024);
  len = 0;
  private ensure(n: number) {
    if (this.len + n <= this.buf.length) return;
    let cap = this.buf.length * 2;
    while (cap < this.len + n) cap *= 2;
    const nb = new Uint8Array(cap);
    nb.set(this.buf.subarray(0, this.len));
    this.buf = nb;
  }
  byte(b: number) {
    this.ensure(1);
    this.buf[this.len++] = b & 0xff;
  }
  bytes(arr: ArrayLike<number>) {
    this.ensure(arr.length);
    this.buf.set(arr as Uint8Array, this.len);
    this.len += arr.length;
  }
  u16le(v: number) {
    this.byte(v);
    this.byte(v >> 8);
  }
  u32le(v: number) {
    this.byte(v);
    this.byte(v >> 8);
    this.byte(v >> 16);
    this.byte(v >> 24);
  }
  result(): Uint8Array<ArrayBuffer> {
    const copy = new Uint8Array(this.len);
    copy.set(this.buf.subarray(0, this.len));
    return copy;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// SVG / raster (PNG · JPEG · WEBP)
// ─────────────────────────────────────────────────────────────────────────────

export function qrToSvgString(opts: QrRenderOptions): Promise<string> {
  return QRCode.toString(opts.value, {
    type: "svg",
    margin: opts.margin ?? MARGIN,
    errorCorrectionLevel: opts.errorCorrection ?? EC,
    color: { dark: opts.fgColor ?? FG, light: opts.bgColor ?? BG },
  });
}

async function qrToCanvas(opts: QrRenderOptions, size: number): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, opts.value, {
    margin: opts.margin ?? MARGIN,
    errorCorrectionLevel: opts.errorCorrection ?? EC,
    width: size,
    color: { dark: opts.fgColor ?? FG, light: opts.bgColor ?? BG },
  });
  return canvas;
}

async function qrToRasterBlob(
  opts: QrRenderOptions,
  mime: "image/png" | "image/jpeg" | "image/webp",
  size: number,
): Promise<Blob> {
  const canvas = await qrToCanvas(opts, size);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Bild konnte nicht erzeugt werden."))),
      mime,
      0.95,
    );
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// GIF (GIF89a, real LZW, 2-colour palette) — no dependency
// ─────────────────────────────────────────────────────────────────────────────

class GifBitWriter {
  private out: number[] = [];
  private cur = 0;
  private n = 0;
  write(code: number, size: number) {
    this.cur |= code << this.n;
    this.n += size;
    while (this.n >= 8) {
      this.out.push(this.cur & 0xff);
      this.cur >>= 8;
      this.n -= 8;
    }
  }
  flush(): number[] {
    if (this.n > 0) {
      this.out.push(this.cur & 0xff);
      this.cur = 0;
      this.n = 0;
    }
    return this.out;
  }
}

/**
 * "Uncompressed" GIF LZW: every pixel is emitted as a literal root code at a
 * fixed width (minCodeSize + 1), and a CLEAR code is re-emitted before the
 * decoder's dictionary would force a wider code. This sidesteps the notorious
 * code-size off-by-one of a full LZW encoder and decodes in every viewer.
 * Larger than real LZW, but QR codes are tiny so the files stay small.
 */
function lzwUncompressed(indices: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  const codeSize = minCodeSize + 1;
  const maxNext = (1 << codeSize) - 1;
  const bw = new GifBitWriter();

  bw.write(clearCode, codeSize);
  let next = clearCode + 2;
  let firstAfterClear = true;

  for (let i = 0; i < indices.length; i++) {
    if (!firstAfterClear && next >= maxNext) {
      bw.write(clearCode, codeSize);
      next = clearCode + 2;
      firstAfterClear = true;
    }
    bw.write(indices[i], codeSize);
    if (firstAfterClear) firstAfterClear = false;
    else next++;
  }

  bw.write(endCode, codeSize);
  return bw.flush();
}

function encodeQrGif(opts: QrRenderOptions, scale: number): Uint8Array<ArrayBuffer> {
  const { dim, idx } = paddedIndices(qrMatrix(opts), opts.margin ?? MARGIN);
  const W = dim * scale;
  const H = dim * scale;

  // Nearest-neighbour upscale into a palette-index bitmap.
  const pixels = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const sy = (y / scale) | 0;
    for (let x = 0; x < W; x++) {
      pixels[y * W + x] = idx[sy * dim + ((x / scale) | 0)];
    }
  }

  const bg = hexToRgb(opts.bgColor ?? BG);
  const fg = hexToRgb(opts.fgColor ?? FG);

  const s = new ByteSink();
  s.bytes([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]); // "GIF89a"
  s.u16le(W);
  s.u16le(H);
  s.byte(0xf7); // global colour table present, 256 entries (8-bit)
  s.byte(0); // background colour index
  s.byte(0); // pixel aspect ratio
  s.bytes(bg); // palette index 0 = background
  s.bytes(fg); // palette index 1 = foreground
  for (let i = 2; i < 256; i++) {
    s.byte(0);
    s.byte(0);
    s.byte(0);
  }
  s.byte(0x2c); // image separator
  s.u16le(0);
  s.u16le(0);
  s.u16le(W);
  s.u16le(H);
  s.byte(0); // no local colour table
  const minCodeSize = 8;
  s.byte(minCodeSize);

  const lzw = lzwUncompressed(pixels, minCodeSize);
  for (let i = 0; i < lzw.length; i += 255) {
    const len = Math.min(255, lzw.length - i);
    s.byte(len);
    for (let j = 0; j < len; j++) s.byte(lzw[i + j]);
  }
  s.byte(0); // block terminator
  s.byte(0x3b); // trailer
  return s.result();
}

// ─────────────────────────────────────────────────────────────────────────────
// PDF (1-bit indexed image XObjects, ASCIIHexDecode) — no dependency
// ─────────────────────────────────────────────────────────────────────────────

export type QrPdfItem = { opts: QrRenderOptions; title?: string };

/** Pack a QR into a 1-bit-per-pixel bitmap. bit 0 → foreground, bit 1 → background. */
function qr1bit(opts: QrRenderOptions): { dim: number; hex: string } {
  const { dim, idx } = paddedIndices(qrMatrix(opts), opts.margin ?? MARGIN);
  const rowBytes = Math.ceil(dim / 8);
  const data = new Uint8Array(rowBytes * dim);
  for (let y = 0; y < dim; y++) {
    for (let x = 0; x < dim; x++) {
      // default 0 = foreground; set bit for background (light) pixels.
      if (idx[y * dim + x] !== 1) data[y * rowBytes + (x >> 3)] |= 0x80 >> (x & 7);
    }
  }
  let hex = "";
  for (let i = 0; i < data.length; i++) hex += data[i].toString(16).padStart(2, "0");
  return { dim, hex };
}

function rgbHex(c: [number, number, number]): string {
  return c.map((n) => n.toString(16).padStart(2, "0")).join("");
}

function pdfEscape(text: string): string {
  // PDF literal strings: keep ASCII, escape (, ) and backslash.
  return text
    .replace(/[\\()]/g, (m) => "\\" + m)
    .replace(/[^\x20-\x7e]/g, "?");
}

export function buildQrPdf(items: QrPdfItem[]): Blob {
  const PAGE_W = 595.28; // A4 portrait, points
  const PAGE_H = 841.89;
  const M = 40;
  const usableW = PAGE_W - M * 2;
  const usableH = PAGE_H - M * 2;
  const single = items.length === 1;

  const perRow = single ? 1 : 3;
  const cellW = usableW / perRow;
  const qrSize = single ? 360 : Math.min(cellW - 14, 160);
  const titleH = 20;
  const cellH = qrSize + titleH;
  const rowsPerPage = Math.max(1, Math.floor(usableH / cellH));
  const perPage = perRow * rowsPerPage;

  // Pre-render every image XObject.
  const images = items.map((it) => {
    const { dim, hex } = qr1bit(it.opts);
    const fg = rgbHex(hexToRgb(it.opts.fgColor ?? FG));
    const bg = rgbHex(hexToRgb(it.opts.bgColor ?? BG));
    return { dim, hex, palette: fg + bg };
  });

  const pageCount = Math.max(1, Math.ceil(items.length / perPage));

  // Object plan:
  //   1 catalog · 2 pages · 3 font
  //   then per item: one image XObject
  //   then per page: content stream + page object
  const FONT_OBJ = 3;
  const imageObjFirst = 4;
  const contentObjFirst = imageObjFirst + items.length;
  const pageObjFirst = contentObjFirst + pageCount;

  const objects: string[] = [];
  const set = (num: number, body: string) => {
    objects[num] = body;
  };

  set(1, "<< /Type /Catalog /Pages 2 0 R >>");

  const kids = Array.from({ length: pageCount }, (_, p) => `${pageObjFirst + p} 0 R`).join(" ");
  set(2, `<< /Type /Pages /Kids [${kids}] /Count ${pageCount} >>`);
  set(FONT_OBJ, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  images.forEach((img, i) => {
    set(
      imageObjFirst + i,
      `<< /Type /XObject /Subtype /Image /Width ${img.dim} /Height ${img.dim} ` +
        `/ColorSpace [/Indexed /DeviceRGB 1 <${img.palette}>] /BitsPerComponent 1 ` +
        `/Filter /ASCIIHexDecode /Length ${img.hex.length + 1} >>\nstream\n${img.hex}>\nendstream`,
    );
  });

  for (let p = 0; p < pageCount; p++) {
    const pageItems = items.slice(p * perPage, p * perPage + perPage);
    let content = "";
    const used: number[] = [];
    pageItems.forEach((it, k) => {
      const globalIndex = p * perPage + k;
      const col = k % perRow;
      const row = Math.floor(k / perRow);
      const cellX = M + col * cellW;
      const qrX = cellX + (cellW - qrSize) / 2;
      const cellTopY = PAGE_H - M - row * cellH;
      const qrY = cellTopY - qrSize;
      const imgNum = imageObjFirst + globalIndex;
      used.push(imgNum);
      content += `q ${qrSize.toFixed(2)} 0 0 ${qrSize.toFixed(2)} ${qrX.toFixed(2)} ${qrY.toFixed(2)} cm /Im${globalIndex} Do Q\n`;
      if (it.title) {
        const label = pdfEscape(it.title.slice(0, 48));
        const ty = qrY - 13;
        content += `BT /F1 9 Tf 1 0 0 1 ${cellX.toFixed(2)} ${ty.toFixed(2)} Tm (${label}) Tj ET\n`;
      }
    });

    const contentNum = contentObjFirst + p;
    set(contentNum, `<< /Length ${content.length} >>\nstream\n${content}endstream`);

    const xobjEntries = used
      .map((num) => `/Im${num - imageObjFirst} ${num} 0 R`)
      .join(" ");
    set(
      pageObjFirst + p,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 ${FONT_OBJ} 0 R >> /XObject << ${xobjEntries} >> >> ` +
        `/Contents ${contentNum} 0 R >>`,
    );
  }

  // Serialise with a real xref table.
  const totalObjs = pageObjFirst + pageCount - 1;
  let pdf = "%PDF-1.5\n%\xff\xff\xff\xff\n";
  const offsets: number[] = [];
  for (let n = 1; n <= totalObjs; n++) {
    offsets[n] = pdf.length;
    pdf += `${n} 0 obj\n${objects[n]}\nendobj\n`;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`;
  for (let n = 1; n <= totalObjs; n++) {
    pdf += `${String(offsets[n]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  // Encode latin1 → bytes (the binary comment + hex content are all <256).
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return new Blob([bytes], { type: "application/pdf" });
}

// ─────────────────────────────────────────────────────────────────────────────
// ZIP (store / no compression, CRC-32) — no dependency
// ─────────────────────────────────────────────────────────────────────────────

let CRC_TABLE: Uint32Array | null = null;
function crc32(buf: Uint8Array): number {
  if (!CRC_TABLE) {
    CRC_TABLE = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      CRC_TABLE[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildZip(files: { name: string; data: Uint8Array }[]): Blob {
  const enc = new TextEncoder();
  const body = new ByteSink();
  const central = new ByteSink();
  const entries = files.map((f) => ({ name: enc.encode(f.name), data: f.data, crc: crc32(f.data) }));

  for (const e of entries) {
    const offset = body.len;
    // Local file header
    body.u32le(0x04034b50);
    body.u16le(20); // version needed
    body.u16le(0); // flags
    body.u16le(0); // method: stored
    body.u16le(0); // mod time
    body.u16le(0x21); // mod date (1980-01-01)
    body.u32le(e.crc);
    body.u32le(e.data.length); // compressed size
    body.u32le(e.data.length); // uncompressed size
    body.u16le(e.name.length);
    body.u16le(0); // extra length
    body.bytes(e.name);
    body.bytes(e.data);

    // Central directory record
    central.u32le(0x02014b50);
    central.u16le(20); // version made by
    central.u16le(20); // version needed
    central.u16le(0);
    central.u16le(0);
    central.u16le(0);
    central.u16le(0x21);
    central.u32le(e.crc);
    central.u32le(e.data.length);
    central.u32le(e.data.length);
    central.u16le(e.name.length);
    central.u16le(0);
    central.u16le(0);
    central.u16le(0);
    central.u16le(0);
    central.u32le(0); // external attrs
    central.u32le(offset);
    central.bytes(e.name);
  }

  const out = new ByteSink();
  out.bytes(body.result());
  const cdOffset = out.len;
  out.bytes(central.result());
  const cdSize = out.len - cdOffset;

  out.u32le(0x06054b50); // end of central directory
  out.u16le(0);
  out.u16le(0);
  out.u16le(entries.length);
  out.u16le(entries.length);
  out.u32le(cdSize);
  out.u32le(cdOffset);
  out.u16le(0);

  return new Blob([out.result()], { type: "application/zip" });
}

// ─────────────────────────────────────────────────────────────────────────────
// Public download helpers
// ─────────────────────────────────────────────────────────────────────────────

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function safeFilename(name: string): string {
  return (
    name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "qr-code"
  );
}

/** Build a downloadable blob for a single QR code in the requested format. */
export async function qrToBlob(opts: QrRenderOptions, format: QrFormat): Promise<Blob> {
  switch (format) {
    case "png":
      return qrToRasterBlob(opts, "image/png", 1024);
    case "jpeg":
      return qrToRasterBlob(opts, "image/jpeg", 1024);
    case "webp":
      return qrToRasterBlob(opts, "image/webp", 1024);
    case "svg":
      return new Blob([await qrToSvgString(opts)], { type: "image/svg+xml" });
    case "gif":
      return new Blob([encodeQrGif(opts, 10)], { type: "image/gif" });
    case "pdf":
      return buildQrPdf([{ opts }]);
  }
}

/** Render a single QR and trigger a download. */
export async function downloadQr(opts: QrRenderOptions, format: QrFormat, baseName: string) {
  const blob = await qrToBlob(opts, format);
  downloadBlob(blob, `${safeFilename(baseName)}.${format}`);
}
