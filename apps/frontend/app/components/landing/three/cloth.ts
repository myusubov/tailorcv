/** Position-based cloth: a grid of points held together by distance constraints. */

export const CLOTH_WIDTH = 3;
export const CLOTH_HEIGHT = 4;
export const CLOTH_COLUMNS = 34;
export const CLOTH_ROWS = 45;

const STEP = 1 / 60;
const MAX_STEPS_PER_FRAME = 3;
const ITERATIONS = 7;
const DAMPING = 0.982;
const GRAB_RADIUS = 0.34;
/** The mat behind the cloth: nothing passes through it. */
const MAT_Z = -0.5;

export type PinId = 0 | 1 | 2;

/** Grid columns of the left, middle and right pins, all on the top row. */
export const PIN_COLUMNS = [
  1,
  (CLOTH_COLUMNS - 1) >> 1,
  CLOTH_COLUMNS - 2,
] as const;

interface Pin {
  index: number;
  isIn: boolean;
  /** 0 to 1 while a pulled corner travels back to its pin. */
  returning: number;
}

interface Grab {
  points: {
    index: number;
    weight: number;
    dx: number;
    dy: number;
    dz: number;
  }[];
  x: number;
  y: number;
  z: number;
}

/**
 * Creates the cloth simulation, hanging from its three pins. `position` is
 * updated in place, so a GPU buffer can share the array.
 */
export function createCloth() {
  const count = CLOTH_COLUMNS * CLOTH_ROWS;
  const home = new Float32Array(count * 3);
  const position = new Float32Array(count * 3);
  const previous = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const indices: number[] = [];

  const at = (column: number, row: number) => row * CLOTH_COLUMNS + column;

  for (let row = 0; row < CLOTH_ROWS; row += 1) {
    for (let column = 0; column < CLOTH_COLUMNS; column += 1) {
      const i = at(column, row);
      const u = column / (CLOTH_COLUMNS - 1);
      const v = row / (CLOTH_ROWS - 1);
      home[i * 3] = (u - 0.5) * CLOTH_WIDTH;
      home[i * 3 + 1] = (0.5 - v) * CLOTH_HEIGHT;
      // A shallow fold so the light has something to catch before the wind starts.
      home[i * 3 + 2] = Math.sin(u * Math.PI * 2.6 + 0.6) * 0.07 * (0.35 + v);
      uv[i * 2] = u;
      uv[i * 2 + 1] = 1 - v;

      if (column < CLOTH_COLUMNS - 1 && row < CLOTH_ROWS - 1) {
        const right = at(column + 1, row);
        const below = at(column, row + 1);
        const across = at(column + 1, row + 1);
        indices.push(i, below, right, right, below, across);
      }
    }
  }

  const links: number[] = [];
  const rests: number[] = [];
  const stiffness: number[] = [];
  const link = (a: number, b: number, strength: number) => {
    links.push(a, b);
    rests.push(
      Math.hypot(
        home[a * 3] - home[b * 3],
        home[a * 3 + 1] - home[b * 3 + 1],
        home[a * 3 + 2] - home[b * 3 + 2],
      ),
    );
    stiffness.push(strength);
  };

  for (let row = 0; row < CLOTH_ROWS; row += 1) {
    for (let column = 0; column < CLOTH_COLUMNS; column += 1) {
      const i = at(column, row);
      if (column + 1 < CLOTH_COLUMNS) link(i, at(column + 1, row), 1);
      if (row + 1 < CLOTH_ROWS) link(i, at(column, row + 1), 1);
      if (column + 1 < CLOTH_COLUMNS && row + 1 < CLOTH_ROWS) {
        link(i, at(column + 1, row + 1), 0.45);
        link(at(column + 1, row), at(column, row + 1), 0.45);
      }
      if (column + 2 < CLOTH_COLUMNS) link(i, at(column + 2, row), 0.22);
      if (row + 2 < CLOTH_ROWS) link(i, at(column, row + 2), 0.22);
    }
  }

  const pins: Pin[] = PIN_COLUMNS.map((column) => ({
    index: at(column, 0),
    isIn: true,
    returning: 1,
  }));

  // 1 = free to move, 0 = held by a pin or a hand.
  const freedom = new Float32Array(count).fill(1);
  let grab: Grab | null = null;
  let leftover = 0;
  let time = 0;
  let homePull = 1;

  const reset = () => {
    position.set(home);
    previous.set(home);
    pins.forEach((pin) => {
      pin.isIn = true;
      pin.returning = 1;
    });
    grab = null;
    homePull = 1;
  };
  reset();

  const holdPins = () => {
    pins.forEach((pin) => {
      if (!pin.isIn) return;
      if (pin.returning < 1)
        pin.returning = Math.min(1, pin.returning + STEP * 1.4);
      const ease = pin.returning * pin.returning * (3 - 2 * pin.returning);
      const pull = pin.returning < 1 ? ease * 0.3 : 1;
      const o = pin.index * 3;
      for (let axis = 0; axis < 3; axis += 1) {
        position[o + axis] += (home[o + axis] - position[o + axis]) * pull;
        previous[o + axis] = position[o + axis];
      }
    });
  };

  const holdGrab = () => {
    if (!grab) return;
    for (const point of grab.points) {
      const o = point.index * 3;
      const follow = 0.35 * point.weight;
      position[o] += (grab.x + point.dx - position[o]) * follow;
      position[o + 1] += (grab.y + point.dy - position[o + 1]) * follow;
      position[o + 2] += (grab.z + point.dz - position[o + 2]) * follow;
    }
  };

  const step = (wind: number) => {
    time += STEP;
    const allPinned = pins.every((pin) => pin.isIn);
    // The cloth remembers its shape only while it hangs undisturbed, which keeps the print readable.
    homePull += ((allPinned && !grab ? 1 : 0) - homePull) * 0.02;
    const gravity = -9 * (1 - homePull * 0.8);

    freedom.fill(1);
    pins.forEach((pin) => {
      if (pin.isIn) freedom[pin.index] = 0;
    });

    for (let i = 0; i < count; i += 1) {
      const o = i * 3;
      const x = position[o];
      const y = position[o + 1];
      const z = position[o + 2];
      const hang = (home[o + 1] - CLOTH_HEIGHT / 2) / -CLOTH_HEIGHT;
      const gust =
        Math.sin(x * 1.5 + y * 0.8 - time * 1.5) * 1.1 +
        Math.sin(x * 0.7 - y * 1.7 + time * 0.9) * 0.8;
      const force = wind * gust * (0.25 + hang);
      const spring = homePull * 5;

      const ax = (home[o] - x) * spring;
      const ay = gravity + (home[o + 1] - y) * spring * 1.4;
      const az = force + (home[o + 2] - z) * spring * 0.5;

      position[o] = x + (x - previous[o]) * DAMPING + ax * STEP * STEP;
      position[o + 1] = y + (y - previous[o + 1]) * DAMPING + ay * STEP * STEP;
      position[o + 2] = z + (z - previous[o + 2]) * DAMPING + az * STEP * STEP;
      previous[o] = x;
      previous[o + 1] = y;
      previous[o + 2] = z;
    }

    for (let pass = 0; pass < ITERATIONS; pass += 1) {
      holdGrab();
      for (let k = 0; k < rests.length; k += 1) {
        const a = links[k * 2];
        const b = links[k * 2 + 1];
        const total = freedom[a] + freedom[b];
        if (total === 0) continue;
        const oa = a * 3;
        const ob = b * 3;
        const dx = position[ob] - position[oa];
        const dy = position[ob + 1] - position[oa + 1];
        const dz = position[ob + 2] - position[oa + 2];
        const length = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const correction =
          ((length - rests[k]) / length / total) * stiffness[k];
        const wa = correction * freedom[a];
        const wb = correction * freedom[b];
        position[oa] += dx * wa;
        position[oa + 1] += dy * wa;
        position[oa + 2] += dz * wa;
        position[ob] -= dx * wb;
        position[ob + 1] -= dy * wb;
        position[ob + 2] -= dz * wb;
      }
      holdPins();
    }

    for (let i = 0; i < count; i += 1) {
      const o = i * 3;
      if (position[o + 2] >= MAT_Z) continue;
      position[o + 2] = MAT_Z;
      // Lying on the mat slows the cloth down a little.
      previous[o] += (position[o] - previous[o]) * 0.12;
      previous[o + 1] += (position[o + 1] - previous[o + 1]) * 0.12;
      previous[o + 2] = MAT_Z;
    }
  };

  return {
    position,
    uv,
    indices,
    reset,
    get isGrabbed() {
      return grab !== null;
    },
    isPinned: (id: PinId) => pins[id].isIn,
    pinnedCount: () => pins.filter((pin) => pin.isIn).length,
    pull(id: PinId) {
      pins[id].isIn = false;
    },
    putBack(id: PinId) {
      if (pins[id].isIn) return;
      pins[id].isIn = true;
      pins[id].returning = 0;
    },
    /** Vertical centre, used to tell when a dropped cloth has left the screen. */
    centreY: () => position[at(CLOTH_COLUMNS >> 1, CLOTH_ROWS >> 1) * 3 + 1],
    grabAt(x: number, y: number, z: number) {
      const points: Grab['points'] = [];
      for (let i = 0; i < count; i += 1) {
        const dx = position[i * 3] - x;
        const dy = position[i * 3 + 1] - y;
        const dz = position[i * 3 + 2] - z;
        const distance = Math.hypot(dx, dy, dz);
        if (distance < GRAB_RADIUS) {
          points.push({
            index: i,
            weight: 1 - distance / GRAB_RADIUS,
            dx,
            dy,
            dz,
          });
        }
      }
      grab = { points, x, y, z };
    },
    moveGrab(x: number, y: number, z: number) {
      if (grab) Object.assign(grab, { x, y, z });
    },
    release() {
      grab = null;
    },
    /** Pushes the cloth away from a passing pointer, as a hand would. */
    brush(x: number, y: number, push: number) {
      for (let i = 0; i < count; i += 1) {
        const o = i * 3;
        const distance = Math.hypot(position[o] - x, position[o + 1] - y);
        if (distance < 0.75) {
          const falloff = 1 - distance / 0.75;
          previous[o + 2] += push * falloff * falloff;
        }
      }
    },
    advance(delta: number, wind: number) {
      leftover = Math.min(leftover + delta, STEP * MAX_STEPS_PER_FRAME);
      while (leftover >= STEP) {
        step(wind);
        leftover -= STEP;
      }
    },
  };
}
