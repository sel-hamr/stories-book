export interface Notch {
  corner: "tl" | "tr" | "bl" | "br";
  width: number;
  height: number;
  /** Radius of the two outer turns into the notch. */
  radius: number;
  /** Radius of the inner corner. Defaults to `radius`. */
  inner?: number;
}

const round = (value: number) => (Math.round(value * 100) / 100).toString();

/** SVG path of a rounded rectangle with an optional bite taken out of one corner. */
export function notchPath(width: number, height: number, radius: number, notch?: Notch) {
  const r = Math.min(radius, width / 2, height / 2);
  if (!notch) {
    return `M${r} 0H${width - r}A${r} ${r} 0 0 1 ${width} ${r}V${height - r}A${r} ${r} 0 0 1 ${width - r} ${height}H${r}A${r} ${r} 0 0 1 0 ${height - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
  }
  const w = Math.min(notch.width, width - r - notch.radius);
  const h = Math.min(notch.height, height - r - notch.radius);
  const outer = Math.min(notch.radius, w / 2, h / 2);
  const inner = Math.min(notch.inner ?? notch.radius, w - outer, h - outer);
  const left = notch.corner === "tl" || notch.corner === "bl";
  const bottom = notch.corner === "bl" || notch.corner === "br";
  // Drawn for the top-right corner, then mirrored; one mirror flips the arc direction.
  const mirrored = left !== bottom;
  const point = (x: number, y: number) =>
    `${round(left ? width - x : x)} ${round(bottom ? height - y : y)}`;
  const arc = (size: number, sweep: 0 | 1, x: number, y: number) =>
    `A${round(size)} ${round(size)} 0 0 ${mirrored ? 1 - sweep : sweep} ${point(x, y)}`;
  return [
    `M${point(r, 0)}`,
    `L${point(width - w - outer, 0)}`,
    arc(outer, 1, width - w, outer),
    `L${point(width - w, h - inner)}`,
    arc(inner, 0, width - w + inner, h),
    `L${point(width - outer, h)}`,
    arc(outer, 1, width, h + outer),
    `L${point(width, height - r)}`,
    arc(r, 1, width - r, height),
    `L${point(r, height)}`,
    arc(r, 1, 0, height - r),
    `L${point(0, r)}`,
    arc(r, 1, r, 0),
    "Z",
  ].join("");
}
