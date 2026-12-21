import { LIQUID_FRAGMENT, LIQUID_VERTEX } from "./liquid-shader";

/** What one frame of the liquid change shows. */
export interface LiquidFrame {
  from: number;
  to: number;
  /** 0 shows `from`, 1 shows `to`. */
  progress: number;
  /** 1 when the carousel moved forward (the liquid runs up), -1 when it went back (down). */
  dir: number;
  seed: number;
  /** A plain crossfade, for reduced motion. */
  fade: boolean;
}

interface Photo {
  texture: WebGLTexture;
  aspect: number;
  loaded: boolean;
  /** The file wanted for it: a slower, older one that arrives late is dropped. */
  source: string;
}

interface LiquidOptions {
  /** A photo's texture arrived. */
  onLoad: (index: number) => void;
  /** The GPU dropped the context: show the photos without the effect. */
  onLost: () => void;
}

const UNIFORMS = [
  "uFrom",
  "uTo",
  "uFromAspect",
  "uToAspect",
  "uAspect",
  "uProgress",
  "uDir",
  "uSeed",
  "uFade",
] as const;

// The card's own colour (#0b1d16), shown for a photo that has not arrived yet.
const PLACEHOLDER = new Uint8Array([11, 29, 22, 255]);

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function link(gl: WebGL2RenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, LIQUID_VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, LIQUID_FRAGMENT);
  if (!vertex || !fragment) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  return program;
}

/**
 * Draws the change between two photos on a canvas. Draws only when asked, so it costs nothing
 * between changes. Returns null when the browser has no WebGL2.
 */
export function createLiquid(canvas: HTMLCanvasElement, { onLoad, onLost }: LiquidOptions) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  const program = gl && link(gl);
  if (!gl || !program) return null;

  const at = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  // One triangle that covers the whole canvas.
  const triangle = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const photos: Photo[] = [];
  let aspect = 1;
  let destroyed = false;
  const lost = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);

  const placeholder = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, PLACEHOLDER);
    return texture;
  };

  // sRGB textures are decoded to linear light when sampled, so the photos mix and shade in linear
  // light; the shader encodes back to sRGB. Mipmaps keep large photos sharp but not shimmering.
  const upload = (photo: Photo, image: HTMLImageElement) => {
    gl.bindTexture(gl.TEXTURE_2D, photo.texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    photo.aspect = image.naturalWidth / image.naturalHeight;
    photo.loaded = true;
  };

  return {
    /**
     * Loads every photo; `onLoad` runs as each one arrives. Called again with sharper files, each
     * photo keeps showing its current file until the new one is on the GPU.
     */
    load(sources: string[]) {
      sources.forEach((source, index) => {
        photos[index] ??= { texture: placeholder(), aspect: 1.5, loaded: false, source };
        const photo = photos[index];
        photo.source = source;
        const image = new Image();
        image.decoding = "async";
        const use = () => {
          if (destroyed || gl.isContextLost() || photo.source !== source) return;
          upload(photo, image);
          onLoad(index);
        };
        image.onload = () => {
          image.decode().then(use, use);
        };
        image.src = source;
      });
    },
    loaded: (index: number) => photos[index]?.loaded ?? false,
    /** Sets the drawing-buffer size in device pixels. */
    resize(width: number, height: number) {
      canvas.width = width;
      canvas.height = height;
      aspect = width / height;
    },
    draw(frame: LiquidFrame) {
      const from = photos[frame.from];
      const to = photos[frame.to];
      if (destroyed || !from || !to || gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, from.texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, to.texture);
      gl.uniform1i(at.uFrom, 0);
      gl.uniform1i(at.uTo, 1);
      gl.uniform1f(at.uFromAspect, from.aspect);
      gl.uniform1f(at.uToAspect, to.aspect);
      gl.uniform1f(at.uAspect, aspect);
      gl.uniform1f(at.uProgress, frame.progress);
      gl.uniform1f(at.uDir, frame.dir);
      gl.uniform1f(at.uSeed, frame.seed);
      gl.uniform1f(at.uFade, frame.fade ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      destroyed = true;
      canvas.removeEventListener("webglcontextlost", lost);
      if (gl.isContextLost()) return;
      for (const photo of photos) gl.deleteTexture(photo.texture);
      gl.deleteBuffer(triangle);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
}

export type Liquid = NonNullable<ReturnType<typeof createLiquid>>;
