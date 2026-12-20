"use client";

import { useEffect, useRef } from "react";

// Widths available in public/media/img as `<name>-<width>.webp`.
const DEFAULT_WIDTHS = [256, 384, 640, 750, 828, 1080, 1200, 1600, 1920, 2400];
const FULL_BLEED_WIDTHS = [384, 640, 750, 828, 1080, 1200, 1600, 1920, 2400];
const THUMBNAIL_WIDTHS = [128, 256, 384];
const WIDTHS: Record<string, number[]> = {
  storybook: FULL_BLEED_WIDTHS,
  "pill-lantern": THUMBNAIL_WIDTHS,
  "pill-stars": THUMBNAIL_WIDTHS,
};

const url = (name: string, width: number) => `/media/img/${name}-${width}.webp`;

interface PictureProps {
  name: string;
  /** First guess at the drawn width, used until the image has been measured. */
  sizes: string;
  alt?: string;
  className?: string;
  draggable?: boolean;
  /** CSS object-position of the crop. */
  position?: string;
}

/**
 * How wide the image is really drawn, in CSS px. With `object-fit: cover` a photo wider than its
 * box overflows it sideways, and transforms (scale, zoom) make it larger still.
 */
function drawnWidth(image: HTMLImageElement) {
  const box = image.getBoundingClientRect();
  if (!box.width || !box.height) return 0;
  const aspect =
    image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 0;
  const cover = aspect ? Math.max(box.width, box.height * aspect) : box.width;
  return Math.ceil(cover);
}

/**
 * A responsive image that fills its positioned parent. Once in the page it measures itself and
 * asks for the file that is sharp at its real drawn size, so a rough `sizes` never blurs it.
 */
export function Picture({ name, sizes, alt = "", className, draggable, position }: PictureProps) {
  const ref = useRef<HTMLImageElement>(null);
  // Every hero image (`hero-light`, `hero-lamp-dark`, ...) is full bleed.
  const widths = WIDTHS[name] ?? (name.startsWith("hero-") ? FULL_BLEED_WIDTHS : DEFAULT_WIDTHS);

  useEffect(() => {
    const image = ref.current;
    if (!image) return;
    let last = 0;
    const fit = () => {
      const width = drawnWidth(image);
      // Only ever grow: a sharper file already loaded is never swapped for a softer one.
      if (width > last * 1.05) {
        last = width;
        image.sizes = `${width}px`;
      }
    };
    const observer = new ResizeObserver(fit);
    observer.observe(image);
    image.addEventListener("load", fit);
    return () => {
      observer.disconnect();
      image.removeEventListener("load", fit);
    };
  }, []);

  return (
    <img
      ref={ref}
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
        objectPosition: position,
      }}
    />
  );
}
