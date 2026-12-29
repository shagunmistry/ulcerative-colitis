/**
 * The feature layout, mirrored from `ml/src/ucml/features.py`.
 *
 * The Python trainer turns each image into 1088 numbers: a 32x32 grayscale image
 * flattened row by row, then that image's per-row mean, then its per-row standard
 * deviation. The browser has to produce the same numbers from the same pixels, so
 * every step here follows the Python line by line.
 */

/** Edge length of the grayscale image the model sees. */
export const PIXEL_SIZE = 32;

/** Number of features for a given edge length: pixels, then row means, then row stds. */
export const vectorLength = (size: number = PIXEL_SIZE) => size * size + 2 * size;

/**
 * Pillow's `convert("L")`: the ITU-R 601-2 luma weights, in integers, rounded by
 * adding half of 2^16 before the shift. Checked against Pillow itself in the tests.
 */
export function luma(red: number, green: number, blue: number): number {
  return (red * 19595 + green * 38470 + blue * 7471 + 0x8000) >> 16;
}

/** Per-row mean and population standard deviation — the same as `numpy.std(axis=1)`. */
export function rowStats(gray: readonly number[], size: number = PIXEL_SIZE): { means: number[]; stds: number[] } {
  const means: number[] = [];
  const stds: number[] = [];
  for (let row = 0; row < size; row += 1) {
    const start = row * size;
    let sum = 0;
    for (let col = 0; col < size; col += 1) sum += gray[start + col]!;
    const mean = sum / size;
    let squares = 0;
    for (let col = 0; col < size; col += 1) {
      const delta = gray[start + col]! - mean;
      squares += delta * delta;
    }
    means.push(mean);
    stds.push(Math.sqrt(squares / size));
  }
  return { means, stds };
}

/**
 * A grayscale image (row-major, 0–255) to the model's feature vector.
 * Pixels are scaled to [0, 1] first, exactly as `load_grayscale` does.
 */
export function imageToVector(gray: readonly number[], size: number = PIXEL_SIZE): number[] {
  if (gray.length !== size * size) {
    throw new RangeError(`expected ${size * size} pixels, got ${gray.length}`);
  }
  const scaled = gray.map((value) => value / 255);
  const { means, stds } = rowStats(scaled, size);
  return [...scaled, ...means, ...stds];
}

/** The names the trainer gives those features, in the same order. */
export function featureNames(size: number = PIXEL_SIZE): string[] {
  const names: string[] = [];
  for (let i = 0; i < size * size; i += 1) names.push(`px_${i}`);
  for (let i = 0; i < size; i += 1) names.push(`rowmean_${i}`);
  for (let i = 0; i < size; i += 1) names.push(`rowstd_${i}`);
  return names;
}

/** The edge length implied by a feature-name list, or null if it is not that layout. */
export function sizeFromFeatureNames(names: readonly string[]): number | null {
  const size = Math.sqrt(names.length + 1) - 1;
  if (!Number.isInteger(size) || size < 1) return null;
  const expected = featureNames(size);
  return names.every((name, i) => name === expected[i]) ? size : null;
}
