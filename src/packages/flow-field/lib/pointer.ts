export interface Size {
  width: number;
  height: number;
}

/** Follows the pointer over a canvas: position, velocity, and the lagging parallax it drives. */
export function createPointer(canvas: HTMLCanvasElement, size: Size) {
  const state = { x: 0, y: 0, vx: 0, vy: 0, idle: 0, present: false, presence: 0 };
  const parallax = { x: 0, y: 0 };
  const goal = { x: 0, y: 0 };
  let lastX = 0;
  let lastY = 0;
  let movedAt = 0;

  const move = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (!state.present) {
      lastX = x;
      lastY = y;
      state.present = true;
    }
    const now = performance.now();
    const seconds = Math.max(8, now - movedAt) / 1000;
    movedAt = now;
    state.vx += ((x - lastX) / seconds - state.vx) * 0.6;
    state.vy += ((y - lastY) / seconds - state.vy) * 0.6;
    state.x = x;
    state.y = y;
    lastX = x;
    lastY = y;
    state.idle = 0;
    goal.x = -((x / Math.max(size.width, 1) - 0.5) * 0.025);
    goal.y = -((y / Math.max(size.height, 1) - 0.5) * 0.025);
  };
  const leave = () => {
    state.present = false;
    goal.x = 0;
    goal.y = 0;
  };

  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("blur", leave);
  document.documentElement.addEventListener("pointerleave", leave);

  return {
    state,
    parallax,
    advance(dt: number) {
      state.idle += dt;
      parallax.x += (goal.x - parallax.x) * Math.min(1, 3 * dt);
      parallax.y += (goal.y - parallax.y) * Math.min(1, 3 * dt);
      state.presence += (Number(state.present) - state.presence) * Math.min(1, 3.5 * dt);
    },
    damp(dt: number) {
      state.vx *= Math.exp(-(10 * dt));
      state.vy *= Math.exp(-(10 * dt));
    },
    /** The push on the fluid. After a pause it blends into a slow drift so the image stays alive. */
    stir(time: number, focusX: number) {
      let { x, y, vx, vy } = state;
      let strength = state.present ? 0.62 * Math.min(1, Math.hypot(vx, vy) / 60) : 0;
      const drift = Math.min(1, Math.max(0, (state.idle - 2.6) / 2));
      if (drift > 0) {
        const angle = 0.55 * time;
        const reachX = 0.2 * size.width;
        const reachY = 0.18 * size.height;
        const keep = 1 - drift;
        const speedX = -Math.sin(angle) * reachX * 0.55;
        const speedY = Math.cos(1.37 * angle) * reachY * 0.55 * 1.37;
        x = x * keep + (size.width * focusX + Math.cos(angle) * reachX) * drift;
        y = y * keep + (0.55 * size.height + Math.sin(1.37 * angle) * reachY) * drift;
        vx = vx * keep + 2.4 * speedX * drift;
        vy = vy * keep + 2.4 * speedY * drift;
        strength = strength * keep + 0.05 * drift;
      }
      return { x, y, vx, vy, strength };
    },
    destroy() {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", leave);
      document.documentElement.removeEventListener("pointerleave", leave);
    },
  };
}

export type Pointer = ReturnType<typeof createPointer>;
