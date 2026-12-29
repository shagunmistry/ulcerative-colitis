/**
 * A small PNG reader, enough to read the committed sample images in the browser's
 * maths path: 8 bits per channel, no interlacing, grayscale, RGB or either with alpha.
 *
 * It exists so the page can run the model on the very bytes anyone can open in an
 * image viewer, instead of on a precomputed answer. The images are committed, so the
 * input is ours to constrain; anything else is rejected rather than guessed at.
 */
import { inflateSync } from "node:zlib";
import { luma } from "./features";

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Channels per pixel for each PNG colour type we accept. */
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 4: 2, 6: 4 };

export interface GrayImage {
  width: number;
  height: number;
  /** One value per pixel, row-major, 0–255. */
  gray: number[];
}

function paeth(left: number, above: number, corner: number): number {
  const estimate = left + above - corner;
  const toLeft = Math.abs(estimate - left);
  const toAbove = Math.abs(estimate - above);
  const toCorner = Math.abs(estimate - corner);
  if (toLeft <= toAbove && toLeft <= toCorner) return left;
  return toAbove <= toCorner ? above : corner;
}

/** The value a filter subtracts before a byte is stored, per the PNG specification. */
function prediction(filter: number, left: number, above: number, corner: number): number {
  switch (filter) {
    case 0:
      return 0;
    case 1:
      return left;
    case 2:
      return above;
    case 3:
      return (left + above) >> 1;
    case 4:
      return paeth(left, above, corner);
    default:
      throw new Error(`unknown PNG filter ${filter}`);
  }
}

function readChunks(bytes: Uint8Array) {
  let header: { width: number; height: number; depth: number; colour: number; interlace: number } | null = null;
  const parts: Uint8Array[] = [];
  let at = SIGNATURE.length;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  while (at + 8 <= bytes.length) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const data = bytes.subarray(at + 8, at + 8 + length);
    if (data.length !== length) throw new Error(`truncated ${type} chunk`);
    if (type === "IHDR") {
      header = {
        width: view.getUint32(at + 8),
        height: view.getUint32(at + 12),
        depth: data[8]!,
        colour: data[9]!,
        interlace: data[12]!,
      };
    } else if (type === "IDAT") {
      parts.push(data);
    } else if (type === "IEND") {
      break;
    }
    at += 12 + length;
  }
  return { header, parts };
}

/** Decodes a PNG to one 0–255 value per pixel, using Pillow's luma weights for colour. */
export function decodePng(bytes: Uint8Array): GrayImage {
  if (SIGNATURE.some((byte, i) => bytes[i] !== byte)) throw new Error("not a PNG");
  const { header, parts } = readChunks(bytes);
  if (!header) throw new Error("PNG has no header");
  const { width, height, depth, colour, interlace } = header;
  if (depth !== 8) throw new Error(`unsupported bit depth ${depth}`);
  if (interlace !== 0) throw new Error("interlaced PNGs are not supported");
  const channels = CHANNELS[colour];
  if (!channels) throw new Error(`unsupported colour type ${colour}`);

  const inflated = inflateSync(Buffer.concat(parts));
  const stride = width * channels;
  if (inflated.length < (stride + 1) * height) throw new Error("PNG image data is short");

  const raw = new Uint8Array(height * stride);
  let at = 0;
  for (let row = 0; row < height; row += 1) {
    const filter = inflated[at]!;
    at += 1;
    for (let col = 0; col < stride; col += 1) {
      const i = row * stride + col;
      const left = col >= channels ? raw[i - channels]! : 0;
      const above = row > 0 ? raw[i - stride]! : 0;
      const corner = col >= channels && row > 0 ? raw[i - stride - channels]! : 0;
      const value = inflated[at]!;
      at += 1;
      raw[i] = (value + prediction(filter, left, above, corner)) & 0xff;
    }
  }

  const gray: number[] = [];
  for (let i = 0; i < raw.length; i += channels) {
    gray.push(channels === 1 || channels === 2 ? raw[i]! : luma(raw[i]!, raw[i + 1]!, raw[i + 2]!));
  }
  return { width, height, gray };
}
