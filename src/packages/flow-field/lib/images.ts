import { smoothClamp } from "./gl";
import { floorStrip, topColor } from "./palette";

export type Mode = "light" | "dark";

export interface Sources {
  light: string;
  dark: string;
  /** Bright where the dithered cells may appear. */
  mask: string;
}

function upload(
  gl: WebGL2RenderingContext,
  texture: WebGLTexture,
  format: number,
  image: HTMLImageElement,
) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, image);
  smoothClamp(gl);
}

function uploadStrip(gl: WebGL2RenderingContext, texture: WebGLTexture, data: Uint8Array) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, data.length / 4, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  smoothClamp(gl);
}

export type Images = ReturnType<typeof createImages>;

/** The textures of both modes of one image. Each mode loads on first request; `onChange` runs after each one arrives. */
export function createImages(gl: WebGL2RenderingContext, sources: Sources, onChange: () => void) {
  const create = () => ({
    texture: gl.createTexture(),
    floor: gl.createTexture(),
    loaded: false,
  });
  const light = { ...create(), top: [0.82, 0.84, 0.85] };
  const dark = { ...create(), top: [0.04, 0.05, 0.06] };
  const modes = { light, dark };
  const mask = gl.createTexture();
  const size = { width: 16, height: 9 };
  let destroyed = false;

  uploadStrip(gl, mask, new Uint8Array([0, 0, 0, 255]));
  uploadStrip(gl, light.floor, new Uint8Array(1024).fill(230));
  uploadStrip(gl, dark.floor, new Uint8Array(1024).fill(20));

  const maskImage = new Image();
  const maskLoaded = new Promise<void>((resolve) => {
    maskImage.onload = () => {
      if (destroyed) return;
      upload(gl, mask, gl.RGBA, maskImage);
      onChange();
      resolve();
    };
    // Without its mask the image still shows, just with no dithered cells.
    maskImage.onerror = () => resolve();
  });
  maskImage.src = sources.mask;
  const loads: Partial<Record<Mode, Promise<void>>> = {};

  return {
    sources,
    light,
    dark,
    mask,
    size,
    maskLoaded,
    load(mode: Mode) {
      loads[mode] ??= new Promise<void>((resolve, reject) => {
        const image = new Image();
        image.decoding = "async";
        const use = () => {
          if (destroyed) return;
          const entry = modes[mode];
          upload(gl, entry.texture, gl.RGB, image);
          size.width = image.naturalWidth;
          size.height = image.naturalHeight;
          entry.top = topColor(image);
          uploadStrip(gl, entry.floor, floorStrip(image));
          entry.loaded = true;
          onChange();
          resolve();
        };
        image.onload = () => {
          image.decode().then(use, use);
        };
        image.onerror = () => reject(new Error(`Could not load ${sources[mode]}`));
        image.src = sources[mode];
      });
      return loads[mode];
    },
    destroy() {
      destroyed = true;
      for (const entry of [light, dark]) {
        gl.deleteTexture(entry.texture);
        gl.deleteTexture(entry.floor);
      }
      gl.deleteTexture(mask);
    },
  };
}
