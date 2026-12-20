// Widths available in public/media/img as `<name>-<width>.webp`.
const DEFAULT_WIDTHS = [256, 384, 640, 750, 828, 1080, 1200];
const FULL_BLEED_WIDTHS = [384, 640, 750, 828, 1080, 1200, 1920];
const THUMBNAIL_WIDTHS = [128, 256, 384];
const WIDTHS: Record<string, number[]> = {
  "hero-light": FULL_BLEED_WIDTHS,
  "hero-dark": FULL_BLEED_WIDTHS,
  storybook: FULL_BLEED_WIDTHS,
  "pill-lantern": THUMBNAIL_WIDTHS,
  "pill-stars": THUMBNAIL_WIDTHS,
};

const url = (name: string, width: number) => `/media/img/${name}-${width}.webp`;

interface PictureProps {
  name: string;
  sizes: string;
  alt?: string;
  className?: string;
  draggable?: boolean;
}

/** A responsive image that fills its positioned parent. */
export function Picture({ name, sizes, alt = "", className, draggable }: PictureProps) {
  const widths = WIDTHS[name] ?? DEFAULT_WIDTHS;
  return (
    <img
      loading="lazy"
      decoding="async"
      alt={alt}
      sizes={sizes}
      srcSet={widths.map((width) => `${url(name, width)} ${width}w`).join(", ")}
      src={url(name, Math.max(...widths))}
      draggable={draggable}
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        color: "transparent",
      }}
    />
  );
}
