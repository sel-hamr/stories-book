import { bindTexture, createTarget, deleteTarget, link, type Target } from "./gl";
import type { Pointer, Size } from "./pointer";
import { CURL_FRAGMENT, FLOW_FRAGMENT } from "./simulation-shaders";

const CELL = 6; // CSS pixels per simulation cell

/** The fluid grid behind the smear: two flow buffers that swap each step, plus a curl pass. */
export function createSimulation(gl: WebGL2RenderingContext, vertex: WebGLShader, size: Size) {
  const curlProgram = link(gl, vertex, CURL_FRAGMENT);
  const flowProgram = link(gl, vertex, FLOW_FRAGMENT);
  if (!curlProgram || !flowProgram) return null;

  const grid: Size = { width: 1, height: 1 };
  let front: Target | null = null;
  let back: Target | null = null;
  let curl: Target | null = null;

  const draw = (target: Target) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, grid.width, grid.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const release = () => {
    deleteTarget(gl, front);
    deleteTarget(gl, back);
    deleteTarget(gl, curl);
  };

  return {
    grid,
    texture: () => front?.texture ?? null,
    resize() {
      const width = Math.max(8, Math.ceil(size.width / CELL));
      const height = Math.max(8, Math.ceil(size.height / CELL));
      if (width === grid.width && height === grid.height && front) return;
      grid.width = width;
      grid.height = height;
      release();
      front = createTarget(gl, width, height);
      back = createTarget(gl, width, height);
      curl = createTarget(gl, width, height);
    },
    step(dt: number, pointer: Pointer, time: number, focusX: number) {
      if (!front || !back || !curl) return;
      const texelX = 1 / grid.width;
      const texelY = 1 / grid.height;

      gl.useProgram(curlProgram.program);
      bindTexture(gl, 0, front.texture);
      gl.uniform1i(curlProgram.uniforms.uFlow, 0);
      gl.uniform2f(curlProgram.uniforms.uTexel, texelX, texelY);
      draw(curl);

      const push = pointer.stir(time, focusX);
      const shortSide = Math.min(size.width, size.height);
      const u = flowProgram.uniforms;
      gl.useProgram(flowProgram.program);
      bindTexture(gl, 0, front.texture);
      bindTexture(gl, 1, curl.texture);
      gl.uniform1i(u.uFlow, 0);
      gl.uniform1i(u.uCurl, 1);
      gl.uniform2f(u.uTexel, texelX, texelY);
      gl.uniform2f(u.uSize, size.width, size.height);
      gl.uniform1f(u.uDt, dt);
      gl.uniform1f(u.uDecay, Math.exp(-(1.45 * dt)));
      gl.uniform1f(u.uRelax, Math.exp(-(1.5 * dt)));
      gl.uniform1f(u.uVorticity, 26);
      gl.uniform2f(u.uPointer, push.x, size.height - push.y);
      gl.uniform2f(u.uPointerVelocity, push.vx, -push.vy);
      gl.uniform1f(u.uPointerStrength, push.strength);
      gl.uniform1f(u.uRadius, Math.max(70, 0.13 * shortSide));
      gl.uniform1f(u.uMaxSpeed, 3200);
      gl.uniform1f(u.uMaxShift, 0.075 * shortSide);
      draw(back);
      [front, back] = [back, front];
    },
    destroy() {
      release();
      gl.deleteProgram(curlProgram.program);
      gl.deleteProgram(flowProgram.program);
    },
  };
}
