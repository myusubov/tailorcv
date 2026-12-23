import { Vector3 } from 'three';

/** Raw sRGB channels, for shaders that do their own colour work. */
export function hexToVector(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return new Vector3(
    (value >> 16) & 255,
    (value >> 8) & 255,
    value & 255,
  ).divideScalar(255);
}

export function isWebglAvailable() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

interface StageOptions {
  canvas: HTMLCanvasElement;
  /** Draw single frames instead of a loop, for people who prefer reduced motion. */
  isStill: boolean;
  onLayout: () => void;
  onFrame: (delta: number) => void;
  onStillFrame: () => void;
}

/** Runs a scene only while its canvas is on screen, and lays it out again whenever the canvas resizes. */
export function createStage({
  canvas,
  isStill,
  onLayout,
  onFrame,
  onStillFrame,
}: StageOptions) {
  let frame = 0;
  let last = 0;
  let isStarted = false;
  let isOnScreen = false;

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    onFrame(delta);
  };
  const update = () => {
    cancelAnimationFrame(frame);
    if (!isStarted || isStill || !isOnScreen) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const redraw = () => {
    if (isStarted && isStill) onStillFrame();
  };

  const resizeObserver = new ResizeObserver(() => {
    onLayout();
    redraw();
  });
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    update();
  });

  return {
    redraw,
    start() {
      isStarted = true;
      onLayout();
      resizeObserver.observe(canvas);
      visibilityObserver.observe(canvas);
      redraw();
    },
    stop() {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
    },
  };
}
