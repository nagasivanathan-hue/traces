import zlib from "node:zlib";
import QRCode from "qrcode";
import { DESIGN_PALETTE } from "@/lib/contrast";

// Compact 5x7 bitmap glyphs (each row is 5 bits wide, MSB left)
const FONT_5X7: Record<string, number[]> = {
  " ": [0, 0, 0, 0, 0, 0, 0],
  "-": [0, 0, 0, 31, 0, 0, 0],
  _: [0, 0, 0, 0, 0, 0, 31],
  ".": [0, 0, 0, 0, 0, 0, 12],
  ",": [0, 0, 0, 0, 0, 4, 8],
  ":": [0, 12, 12, 0, 12, 12, 0],
  "/": [1, 2, 4, 8, 16, 0, 0],
  "(": [4, 8, 16, 16, 16, 8, 4],
  ")": [8, 4, 2, 2, 2, 4, 8],
  "+": [0, 4, 4, 31, 4, 4, 0],
  "|": [4, 4, 4, 4, 4, 4, 4],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31],
  "3": [31, 2, 4, 6, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [28, 18, 17, 17, 17, 18, 28],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
};

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i]!;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export class RasterCanvas {
  readonly width: number;
  readonly height: number;
  private readonly rgba: Uint8Array;

  constructor(width: number, height: number, fillHex = DESIGN_PALETTE.cream) {
    this.width = width;
    this.height = height;
    this.rgba = new Uint8Array(width * height * 4);
    this.fillRect(0, 0, width, height, fillHex);
  }

  private parseHex(hex: string): [number, number, number, number] {
    const clean = hex.replace("#", "");
    const r = Number.parseInt(clean.slice(0, 2), 16) || 0;
    const g = Number.parseInt(clean.slice(2, 4), 16) || 0;
    const b = Number.parseInt(clean.slice(4, 6), 16) || 0;
    return [r, g, b, 255];
  }

  fillRect(x: number, y: number, w: number, h: number, hex: string): void {
    const [r, g, b, a] = this.parseHex(hex);
    const xStart = Math.max(0, Math.floor(x));
    const yStart = Math.max(0, Math.floor(y));
    const xEnd = Math.min(this.width, Math.floor(x + w));
    const yEnd = Math.min(this.height, Math.floor(y + h));
    for (let py = yStart; py < yEnd; py += 1) {
      for (let px = xStart; px < xEnd; px += 1) {
        const idx = (py * this.width + px) * 4;
        this.rgba[idx] = r;
        this.rgba[idx + 1] = g;
        this.rgba[idx + 2] = b;
        this.rgba[idx + 3] = a;
      }
    }
  }

  drawText(text: string, x: number, y: number, scale: number, hex: string): void {
    const upper = text.toUpperCase();
    let cursorX = x;
    for (const ch of upper) {
      const glyph = FONT_5X7[ch] ?? FONT_5X7[" "]!;
      for (let row = 0; row < 7; row += 1) {
        const bits = glyph[row] ?? 0;
        for (let col = 0; col < 5; col += 1) {
          if ((bits & (1 << (4 - col))) !== 0) {
            this.fillRect(
              cursorX + col * scale,
              y + row * scale,
              scale,
              scale,
              hex
            );
          }
        }
      }
      cursorX += 6 * scale;
      if (cursorX > this.width - 24) break;
    }
  }

  drawQrMatrix(value: string, x: number, y: number, targetSize: number): void {
    const qr = QRCode.create(value, { errorCorrectionLevel: "Q" });
    const count = qr.modules.size;
    const quiet = 2;
    const totalModules = count + quiet * 2;
    const cellSize = Math.max(2, Math.floor(targetSize / totalModules));
    const boxSize = cellSize * totalModules;

    this.fillRect(x, y, boxSize, boxSize, DESIGN_PALETTE.white);
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (qr.modules.get(row, col)) {
          this.fillRect(
            x + (col + quiet) * cellSize,
            y + (row + quiet) * cellSize,
            cellSize,
            cellSize,
            DESIGN_PALETTE.ink
          );
        }
      }
    }
  }

  toPngBuffer(): Buffer {
    const stride = this.width * 4 + 1;
    const raw = Buffer.alloc(stride * this.height);
    for (let y = 0; y < this.height; y += 1) {
      const rowOffset = y * stride;
      raw[rowOffset] = 0; // filter None
      const srcOffset = y * this.width * 4;
      raw.set(this.rgba.subarray(srcOffset, srcOffset + this.width * 4), rowOffset + 1);
    }

    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.width, 0);
    ihdr.writeUInt32BE(this.height, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // RGBA
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;

    const compressed = zlib.deflateSync(raw);
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

    return Buffer.concat([
      signature,
      pngChunk("IHDR", ihdr),
      pngChunk("IDAT", compressed),
      pngChunk("IEND", Buffer.alloc(0)),
    ]);
  }
}
