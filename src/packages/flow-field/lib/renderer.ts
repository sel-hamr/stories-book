import { DISPLAY_FRAGMENT } from "./display-shader";
import { bindTexture, compile, link } from "./gl";
import type { Images, Mode, Sources } from "./images";
import { createPointer, type Size } from "./pointer";
import { createScenes } from "./scenes";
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
  let ownMode: Mode = options.dark ? "dark" : "light";
  const scenes = createScenes(gl, options.sources, {
    mode: () => ownMode,
    instant: () => reducedMotion,
    onChange: () => {
      redrawIfStill();
      if (scenes.previous) play();
    },
    onSettled: () => scheduleOtherMode(),
  });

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

  /** Binds light, dark and light floor to three units from `unit`. Until a mode has loaded, the other stands in for it. */
  const bindImages = (
    images: Images,
    unit: number,
    at: Record<"light" | "dark" | "floorLight", WebGLUniformLocation | null>,
  ) => {
    const { light, dark } = images;
    bindTexture(gl, unit, light.loaded ? light.texture : dark.texture);
    bindTexture(gl, unit + 1, dark.loaded ? dark.texture : light.texture);
    bindTexture(gl, unit + 2, light.floor);
    gl.uniform1i(at.light, unit);
    gl.uniform1i(at.dark, unit + 1);
    gl.uniform1i(at.floorLight, unit + 2);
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
    const change = scenes.progress(now);
    const images = scenes.current;
    const from = scenes.previous ?? images;
    const { parallax, state } = pointer;
    const u = display.uniforms;
    gl.useProgram(display.program);
    bindImages(images, 0, { light: u.uLight, dark: u.uDark, floorLight: u.uFloorLight });
    bindImages(from, 6, { light: u.uFromLight, dark: u.uFromDark, floorLight: u.uFromFloorLight });
    bindTexture(gl, 3, flow);
    bindTexture(gl, 4, images.dark.floor);
    bindTexture(gl, 5, images.mask);
    bindTexture(gl, 9, from.dark.floor);
    bindTexture(gl, 10, from.mask);
    gl.uniform1i(u.uFlow, 3);
    gl.uniform1i(u.uFloorDark, 4);
    gl.uniform1i(u.uMask, 5);
    gl.uniform1i(u.uFromFloorDark, 9);
    gl.uniform1i(u.uFromMask, 10);
    gl.uniform2f(u.uFromImageSize, from.size.width, from.size.height);
    gl.uniform3fv(u.uFromTopLight, from.light.top);
    gl.uniform3fv(u.uFromTopDark, from.dark.top);
    gl.uniform1f(u.uBlend, change.blend);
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
    gl.uniform1f(u.uSwap, Math.max(swap, change.swap));
    gl.uniform3fv(u.uTopLight, images.light.top);
    gl.uniform3fv(u.uTopDark, images.dark.top);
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
    // Reduced motion only runs the loop to finish an image change, then stops.
    if (reducedMotion && !scenes.previous) pause();
    const dt = Math.min((now - lastFrame) / 1000, 1 / 30);
    lastFrame = now;
    render(dt);
  };
  const play = () => {
    if (running || !ready || !onScreen || !pageVisible || destroyed) return;
    if (reducedMotion && !scenes.previous) return;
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
  let idle = 0;
  const scheduleOtherMode = () => {
    if (destroyed || idle) return;
    const load = () => {
      idle = 0;
      if (!destroyed) scenes.current.load(ownMode === "dark" ? "light" : "dark").catch(() => {});
    };
    idle =
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(load, { timeout: 4000 })
        : window.setTimeout(load, 2500);
  };

  return {
    ready: scenes.ready().then(() => {
      if (destroyed) return;
      ready = true;
      render(0);
      play();
      scheduleOtherMode();
    }),
    setDark(isDark: boolean) {
      ownMode = isDark ? "dark" : "light";
      scenes.loadMode(ownMode);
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
    /** Dissolve into another image once it has loaded. */
    setSources(sources: Sources) {
      scenes.show(sources);
    },
    /** Load the image likely to come next, so the change starts without a wait. */
    preload(sources: Sources | null) {
      scenes.preload(sources);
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
      scenes.destroy();
      simulation.destroy();
      gl.deleteBuffer(quad);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(display.program);
      gl.deleteShader(vertex);
    },
  };
}

export type Renderer = NonNullable<ReturnType<typeof createRenderer>>;
