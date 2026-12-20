// Colours read from the image itself, so it can extend past its own edges.

type Rgb = [number, number, number];

const FLOOR_WIDTH = 256;
const FLOOR_ROWS = 8;
const SMOOTHING = 14;

function pixels(
  image: HTMLImageElement,
  source: { y: number; height: number },
  width: number,
  height: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, source.y, image.naturalWidth, source.height, 0, 0, width, height);
  return context.getImageData(0, 0, width, height).data;
}

/** Average colour (0..1) of the top edge, used above the image. */
export function topColor(image: HTMLImageElement): Rgb {
  const height = Math.max(2, Math.round(0.03 * image.naturalHeight));
  const data = pixels(image, { y: 0, height }, 64, 4);
  if (!data) return [0.5, 0.5, 0.5];
  const sum: Rgb = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    for (let c = 0; c < 3; c++) sum[c] += data[i + c];
  }
  const count = data.length / 4;
  return [sum[0] / count / 255, sum[1] / count / 255, sum[2] / count / 255];
}

/** A 256x1 RGBA strip of the bottom edge with the dark subject removed, used as the floor. */
export function floorStrip(image: HTMLImageElement) {
  const strip = new Uint8Array(FLOOR_WIDTH * 4);
  const height = image.naturalHeight;
  const data = pixels(
    image,
    { y: Math.round(0.9 * height), height: Math.round(0.095 * height) },
    FLOOR_WIDTH,
    FLOOR_ROWS,
  );
  if (!data) return strip.fill(128);

  const columns: Rgb[] = [];
  for (let x = 0; x < FLOOR_WIDTH; x++) {
    const sum: Rgb = [0, 0, 0];
    for (let y = 0; y < FLOOR_ROWS; y++) {
      const at = (FLOOR_WIDTH * y + x) * 4;
      for (let c = 0; c < 3; c++) sum[c] += data[at + c];
    }
    columns.push([sum[0] / FLOOR_ROWS, sum[1] / FLOOR_ROWS, sum[2] / FLOOR_ROWS]);
  }

  // Columns much darker than the backdrop belong to the subject: bridge over them.
  const luminance = columns.map(([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b);
  const backdrop = [...luminance].sort((a, b) => a - b)[Math.floor(0.6 * FLOOR_WIDTH)];
  const keep = luminance.map((value) => value >= 0.72 * backdrop);
  const bridged = columns.map((column, x): Rgb => {
    if (keep[x]) return column;
    let before = x - 1;
    while (before >= 0 && !keep[before]) before--;
    let after = x + 1;
    while (after < FLOOR_WIDTH && !keep[after]) after++;
    const left = before >= 0 ? columns[before] : undefined;
    const right = after < FLOOR_WIDTH ? columns[after] : undefined;
    const amount = left && right ? (x - before) / (after - before) : 0;
    const from = left ?? right ?? [128, 128, 128];
    const to = right ?? left ?? [128, 128, 128];
    return [
      from[0] + (to[0] - from[0]) * amount,
      from[1] + (to[1] - from[1]) * amount,
      from[2] + (to[2] - from[2]) * amount,
    ];
  });

  for (let x = 0; x < FLOOR_WIDTH; x++) {
    const sum: Rgb = [0, 0, 0];
    for (let offset = -SMOOTHING; offset <= SMOOTHING; offset++) {
      const column = bridged[Math.min(FLOOR_WIDTH - 1, Math.max(0, x + offset))];
      for (let c = 0; c < 3; c++) sum[c] += column[c];
    }
    const count = SMOOTHING * 2 + 1;
    strip.set([sum[0] / count, sum[1] / count, sum[2] / count, 255], x * 4);
  }
  return strip;
}
