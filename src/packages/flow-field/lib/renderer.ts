import { DISPLAY_FRAGMENT } from "./display-shader";
import { bindTexture, compile, link } from "./gl";
import { createImages, type Mode, type Sources } from "./images";
import { createPointer, type Size } from "./pointer";
import { createSimulation } from "./simulation";
import { QUAD_VERTEX } from "./simulation-shaders";

const INTRO_MS = 2200;
const MODE_CHANGE_MS = 800;

export interface Fit {
  /** Point of the image (0..1) to keep in view. */
  focus: [number, number];
  zoom: number;
}

interface RendererOptions {
  sources: Sources;
  dark: boolean;
  fit: Fit;
  reducedMotion: boolean;
  intro: boolean;
}

/** Returns null when the browser cannot run the effect. */
export function createRenderer(canvas: HTMLCanvasElement, options: RendererOptions) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!gl?.getExtension("EXT_color_buffer_float")) return null;

  const size: Size = { width: 1, height: 1 };
  const vertex = compile(gl, gl.VERTEX_SHADER, QUAD_VERTEX);
  if (!vertex) return null;
  const simulation = createSimulation(gl, vertex, size);
  const display = link(gl, vertex, DISPLAY_FRAGMENT);
  if (!simulation || !display) return null;

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  let { fit, reducedMotion } = options;
  let fade: [number, number] = [1e5, 1e5 + 1];
  let introAt = options.intro ? null : Number.NEGATIVE_INFINITY;
  let ready = false;
  let running = false;
  let onScreen = true;
  let pageVisible = document.visibilityState !== "hidden";
  let destroyed = false;
  let pixelRatio = 1;
  let time = 0;
  let lastFrame = 0;
  let request = 0;
  // Light is 0, dark is 1.
  const mix = { value: Number(options.dark), from: 0, to: Number(options.dark), at: -1 };

  const pointer = createPointer(canvas, size);
  const images = createImages(gl, options.sources, () => redrawIfStill());

  /** Progress of a light/dark change. `swap` peaks halfway and adds the smear. */
  const modeChange = (now: number) => {
    if (mix.at < 0 || reducedMotion) return { value: mix.to, swap: 0 };
    const t = Math.min(1, Math.max(0, (now - mix.at) / MODE_CHANGE_MS));
    if (t >= 1) mix.at = -1;
    return {
      value: mix.from + (mix.to - mix.from) * (1 - (1 - t) ** 3),
      swap: Math.sin(Math.PI * t),
    };
  };

  const introProgress = (now: number) => {
    if (reducedMotion) return 1;
    if (introAt === null) return 0;
    return Math.min(1, Math.max(0, (now - introAt) / INTRO_MS));
  };

  const paint = (now: number) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const flow = simulation.texture();
    if (!ready || !flow) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }
    const { value, swap } = modeChange(now);
    mix.value = value;
    const { light, dark } = images;
    const { parallax, state } = pointer;
    const u = display.uniforms;
    gl.useProgram(display.program);
    // Until the second mode has loaded, the first one stands in for it.
    bindTexture(gl, 0, light.loaded ? light.texture : dark.texture);
    bindTexture(gl, 1, dark.loaded ? dark.texture : light.texture);
    bindTexture(gl, 2, flow);
    bindTexture(gl, 3, light.floor);
    bindTexture(gl, 4, dark.floor);
    bindTexture(gl, 5, images.mask);
    gl.uniform1i(u.uLight, 0);
    gl.uniform1i(u.uDark, 1);
    gl.uniform1i(u.uFlow, 2);
    gl.uniform1i(u.uFloorLight, 3);
    gl.uniform1i(u.uFloorDark, 4);
    gl.uniform1i(u.uMask, 5);
    gl.uniform1f(u.uTime, time);
    gl.uniform2f(u.uPointer, state.x, state.y);
    gl.uniform1f(u.uPointerActive, state.presence);
    gl.uniform2f(u.uDepth, parallax.x * size.width * 0.7, parallax.y * size.height * 0.7);
    gl.uniform2f(u.uFade, fade[0], fade[1]);
    gl.uniform2f(u.uSize, size.width, size.height);
    gl.uniform2f(u.uSimSize, simulation.grid.width, simulation.grid.height);
    gl.uniform1f(u.uDpr, pixelRatio);
    gl.uniform2f(u.uImageSize, images.size.width, images.size.height);
    gl.uniform2f(u.uFocus, fit.focus[0], fit.focus[1]);
    gl.uniform1f(u.uZoom, fit.zoom);
    gl.uniform2f(u.uParallax, parallax.x, parallax.y);
    gl.uniform1f(u.uIntro, introProgress(now));
    gl.uniform1f(u.uMix, value);
    gl.uniform1f(u.uSwap, swap);
    gl.uniform3f(u.uTopLight, light.top[0], light.top[1], light.top[2]);
    gl.uniform3f(u.uTopDark, dark.top[0], dark.top[1], dark.top[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const render = (dt: number) => {
    const now = performance.now();
    if (!reducedMotion && dt > 0) {
      time += dt;
      pointer.advance(dt);
      simulation.step(dt, pointer, time, fit.focus[0]);
      pointer.damp(dt);
    }
    paint(now);
  };
  const redrawIfStill = () => {
    if (!running) render(0);
  };
  const loop = (now: number) => {
    request = requestAnimationFrame(loop);
    const dt = Math.min((now - lastFrame) / 1000, 1 / 30);
    lastFrame = now;
    render(dt);
  };
  const play = () => {
    if (running || reducedMotion || !ready || !onScreen || !pageVisible || destroyed) return;
    running = true;
    lastFrame = performance.now();
    request = requestAnimationFrame(loop);
  };
  const pause = () => {
    running = false;
    cancelAnimationFrame(request);
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    size.width = Math.max(1, rect.width);
    size.height = Math.max(1, rect.height);
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(size.width * pixelRatio);
    canvas.height = Math.round(size.height * pixelRatio);
    simulation.resize();
    redrawIfStill();
  };
  const onVisibility = () => {
    pageVisible = document.visibilityState !== "hidden";
    if (pageVisible) play();
    else pause();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const screenObserver = new IntersectionObserver(
    (entries) => {
      onScreen = entries[entries.length - 1]?.isIntersecting ?? true;
      if (onScreen) play();
      else pause();
    },
    { rootMargin: "120px" },
  );
  screenObserver.observe(canvas);
  document.addEventListener("visibilitychange", onVisibility);
  resize();

  // Load the current mode first; the other one waits for an idle moment or a switch.
  const first: Mode = options.dark ? "dark" : "light";
  const second: Mode = options.dark ? "light" : "dark";
  let secondRequested = false;
  const loadSecond = () => {
    if (secondRequested || destroyed) return;
    secondRequested = true;
    images.load(second).catch(() => undefined);
  };

  return {
    ready: images.load(first).then(() => {
      if (destroyed) return;
      ready = true;
      render(0);
      play();
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(loadSecond, { timeout: 4000 });
      } else {
        window.setTimeout(loadSecond, 2500);
      }
    }),
    setDark(isDark: boolean) {
      if ((isDark ? "dark" : "light") === second) loadSecond();
      const to = Number(isDark);
      if (to === mix.to) return;
      mix.from = mix.value;
      mix.to = to;
      mix.at = performance.now();
      redrawIfStill();
    },
    setFit(next: Fit) {
      fit = next;
      redrawIfStill();
    },
    /** Blend the image into its floor colour between these two heights (CSS px from the top). */
    setFade(from: number, to: number) {
      fade = [from, to];
      redrawIfStill();
    },
    setReducedMotion(reduced: boolean) {
      reducedMotion = reduced;
      if (reduced) {
        pause();
        render(0);
      } else play();
    },
    startIntro(at: number) {
      introAt = at;
      redrawIfStill();
    },
    destroy() {
      destroyed = true;
      pause();
      resizeObserver.disconnect();
      screenObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      pointer.destroy();
      images.destroy();
      simulation.destroy();
      gl.deleteBuffer(quad);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(display.program);
      gl.deleteShader(vertex);
    },
  };
}

export type Renderer = NonNullable<ReturnType<typeof createRenderer>>;
