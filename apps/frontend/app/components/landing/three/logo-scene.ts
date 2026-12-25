import {
  CanvasTexture,
  CapsuleGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  Scene,
  ShadowMaterial,
  Shape,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

import { gsap } from '../gsap';
import { createStage, isWebglAvailable } from './stage';

// Must match public/brand/tailorcv-mark-primary.svg: the outline first, then the hole.
const MARK_PATH =
  'M79.63 92.81C74.02 96.69 66.13 96.53 59.58 94.36C53.04 92.2 48.05 88.99 43.07 88.09C38.08 87.18 32.29 88.43 25.4 88.15C18.52 87.86 11.07 85.23 7.19 79.63C3.31 74.02 3.47 66.13 5.64 59.58C7.8 53.04 11.01 48.05 11.91 43.07C12.82 38.08 11.57 32.29 11.85 25.4C12.14 18.52 14.77 11.07 20.37 7.19C25.98 3.31 33.87 3.47 40.42 5.64C46.96 7.8 51.95 11.01 56.93 11.91C61.92 12.82 67.71 11.57 74.6 11.85C81.48 12.14 88.93 14.77 92.81 20.37C96.69 25.98 96.53 33.87 94.36 40.42C92.2 46.96 88.99 51.95 88.09 56.93C87.18 61.92 88.43 67.71 88.15 74.6C87.86 81.48 85.23 88.93 79.63 92.81ZM77.36 39.32A15.35 15.35 0 1 0 46.66 39.32A15.35 15.35 0 1 0 77.36 39.32Z';
const MARK_CENTRE = 50;
const MARK_SCALE = 0.072;
const DEPTH = 0.5;
const BEVEL_WIDTH = 0.2;
const BEVEL_THICKNESS = 0.28;
const STITCH_INSET = 0.3;
const STITCH_SPACING = 0.25;

const REST = { x: 0.1, y: -0.42 };

/** Reads one closed line of the SVG path as points centred on the origin, with y pointing up. */
function toLoop(line: Path) {
  const points = line
    .getPoints(12)
    .map(
      ({ x, y }) =>
        new Vector2(
          (x - MARK_CENTRE) * MARK_SCALE,
          (MARK_CENTRE - y) * MARK_SCALE,
        ),
    );
  // The closing point repeats the first one, which would leave a seam without a direction there.
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point.distanceTo(previous) > 1e-4;
  });
}

/** Extrudes the mark into a padded patch with a rounded edge, shaded smoothly along its curves. */
function createPatchGeometry(outline: Vector2[], hole: Vector2[]) {
  const shape = new Shape(outline);
  shape.holes.push(new Path(hole));
  const extruded = new ExtrudeGeometry(shape, {
    depth: DEPTH,
    bevelEnabled: true,
    bevelSize: BEVEL_WIDTH,
    bevelOffset: -BEVEL_WIDTH,
    bevelThickness: BEVEL_THICKNESS,
    bevelSegments: 10,
  });
  extruded.translate(0, 0, -DEPTH / 2);

  const geometry = toCreasedNormals(extruded, Math.PI / 4);
  // Smoothing also tilts the rim of the flat faces, which shows as streaks across their long triangles.
  const { position, normal } = geometry.attributes;
  geometry.groups
    .filter(({ materialIndex }) => materialIndex === 0)
    .forEach(({ start, count }) => {
      for (let i = start; i < start + count; i += 1) {
        normal.setXYZ(i, 0, 0, Math.sign(position.getZ(i)));
      }
    });
  return geometry;
}

/** Evenly spaced stitches just inside the edge, each with the direction the seam runs in. */
function getStitches(loop: Vector2[]) {
  const seam = new Path(
    loop.map((point, index) => {
      const previous = loop[(index + loop.length - 1) % loop.length];
      const next = loop[(index + 1) % loop.length];
      const along = next.clone().sub(previous).normalize();
      // The outline runs clockwise and the hole anticlockwise, so the cloth is on the right of both.
      return new Vector2(
        point.x + along.y * STITCH_INSET,
        point.y - along.x * STITCH_INSET,
      );
    }),
  );
  seam.closePath();

  const points = seam.getSpacedPoints(
    Math.round(seam.getLength() / STITCH_SPACING),
  );
  return points.slice(1).map((end, index) => {
    const start = points[index];
    return {
      position: start.clone().lerp(end, 0.5),
      angle: Math.atan2(end.y - start.y, end.x - start.x),
    };
  });
}

/** A small tile of diagonal ridges, used as a bump map so the wool reads as twill. */
function createTwill() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(size, size);
    for (let i = 0; i < size * size; i += 1) {
      const x = i % size;
      const y = Math.floor(i / size);
      const ridge = Math.sin(((x + y) / 16) * Math.PI * 2) * 0.5 + 0.5;
      const value = 120 + ridge * 90 + Math.random() * 45;
      image.data.set([value, value, value, 255], i * 4);
    }
    ctx.putImageData(image, 0, 0);
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(2.6, 2.6);
  return texture;
}

interface LogoSceneOptions {
  canvas: HTMLCanvasElement;
  isStill: boolean;
}

export type LogoScene = NonNullable<ReturnType<typeof createLogoScene>>;

/** Builds the closing scene: the logo as a sewn wool patch that can be spun. Returns null without WebGL. */
export function createLogoScene({ canvas, isStill }: LogoSceneOptions) {
  if (!isWebglAvailable()) return null;

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 1, 60);

  const { paths } = new SVGLoader().parse(
    `<svg xmlns="http://www.w3.org/2000/svg"><path d="${MARK_PATH}"/></svg>`,
  );
  const [outline, hole] = paths[0].subPaths.map(toLoop);

  const twill = createTwill();
  const wool = new MeshPhysicalMaterial({
    color: '#f5b1da',
    roughness: 0.92,
    sheen: 1,
    sheenColor: '#e8a9cd',
    sheenRoughness: 0.45,
    bumpMap: twill,
    bumpScale: 1.5,
  });
  const patchGeometry = createPatchGeometry(outline, hole);
  const body = new Mesh(patchGeometry, wool);
  body.castShadow = true;
  body.receiveShadow = true;

  const thread = new MeshStandardMaterial({ color: '#4a1742', roughness: 0.7 });
  const stitchGeometry = new CapsuleGeometry(0.03, 0.12, 4, 8);
  const stitches = [...getStitches(outline), ...getStitches(hole)];
  const seam = new InstancedMesh(stitchGeometry, thread, stitches.length * 2);
  // Three.js would measure the seam on the first frame, before any stitch is sewn, and never draw it.
  seam.frustumCulled = false;
  const matrix = new Matrix4();
  const lay = new Quaternion();
  const axis = new Vector3(0, 0, 1);
  const unit = new Vector3(1, 1, 1);
  const stitchHeight = DEPTH / 2 + BEVEL_THICKNESS + 0.004;
  stitches.forEach(({ position, angle }, index) => {
    lay.setFromAxisAngle(axis, angle - Math.PI / 2);
    // Front and back alternate, so raising the drawn count sews both faces together.
    [1, -1].forEach((face, faceIndex) => {
      matrix.compose(
        new Vector3(position.x, position.y, face * stitchHeight),
        lay,
        unit,
      );
      seam.setMatrixAt(index * 2 + faceIndex, matrix);
    });
  });

  const patch = new Group();
  patch.add(body, seam);
  scene.add(patch);

  // Stronger light clips the pale pink to white.
  const key = new DirectionalLight('#fff6f2', 2.8);
  key.position.set(-5, 7, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 8;
  key.shadow.bias = -0.0015;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, {
    left: -7,
    right: 7,
    top: 7,
    bottom: -7,
    near: 1,
    far: 30,
  });
  const rim = new DirectionalLight('#ffe4f3', 1.4);
  rim.position.set(6, 2, -3);
  scene.add(key, rim, new HemisphereLight('#fff0f7', '#a88a9c', 1.5));

  const wall = new Mesh(
    new PlaneGeometry(60, 40),
    new ShadowMaterial({ opacity: 0.4, color: '#2b1026' }),
  );
  wall.position.z = -2.1;
  wall.receiveShadow = true;
  scene.add(wall);

  // Spin ----------------------------------------------------------------
  const spin = { x: REST.x, y: REST.y, speedX: 0, speedY: 0 };
  let drag: { x: number; y: number } | null = null;
  let time = 0;

  const onDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    drag = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  };
  const onUp = () => {
    drag = null;
  };
  const onMove = (event: PointerEvent) => {
    if (!drag) return;
    // A context menu can swallow the pointerup.
    if (event.buttons === 0) {
      onUp();
      return;
    }
    spin.speedY = (event.clientX - drag.x) * 0.55;
    spin.speedX = (event.clientY - drag.y) * 0.3;
    drag = { x: event.clientX, y: event.clientY };
  };
  const listeners = new AbortController();
  if (!isStill) {
    const { signal } = listeners;
    canvas.addEventListener('pointerdown', onDown, { signal });
    canvas.addEventListener('pointermove', onMove, { signal });
    canvas.addEventListener('pointerup', onUp, { signal });
    canvas.addEventListener('pointercancel', onUp, { signal });
  }

  const arrival = isStill ? { turned: 1, sewn: 1 } : { turned: 0, sewn: 0 };
  const draw = () => {
    const away = 1 - arrival.turned;
    patch.position.set(0, away * -1.2, away * 1.5);
    patch.rotation.set(spin.x + away * 0.4, spin.y - away * 1.9, away * -0.5);
    seam.count = Math.round(arrival.sewn * stitches.length) * 2;
    renderer.render(scene, camera);
  };

  const stage = createStage({
    canvas,
    isStill,
    onLayout: () => {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;
      renderer.setSize(clientWidth, clientHeight, false);
      camera.aspect = clientWidth / clientHeight;
      // Keeps the whole patch in frame however narrow the canvas gets.
      camera.position.z = 18.5 * Math.max(1, 0.92 / camera.aspect);
      camera.updateProjectionMatrix();
    },
    onFrame: (delta) => {
      time += delta;
      if (!drag) {
        // Turns settle at the nearest front view, with a slow sway once at rest.
        const front =
          Math.round((spin.y - REST.y) / (Math.PI * 2)) * Math.PI * 2 + REST.y;
        spin.speedY +=
          (front + Math.sin(time * 0.7) * 0.16 - spin.y) * 3.2 * delta;
        spin.speedX +=
          (REST.x + Math.sin(time * 0.5) * 0.05 - spin.x) * 9 * delta;
      }
      const friction = Math.exp(-delta * (drag ? 14 : 1.5));
      spin.speedY *= friction;
      spin.speedX *= friction;
      spin.y += spin.speedY * delta;
      spin.x = MathUtils.clamp(spin.x + spin.speedX * delta, -0.9, 0.9);
      draw();
    },
    onStillFrame: draw,
  });
  stage.start();

  return {
    /** Swings the patch round to face the visitor and sews its seams; until then it hangs turned away. */
    reveal: () =>
      gsap
        .timeline()
        .to(arrival, {
          turned: 1,
          duration: 1.7,
          ease: 'elastic.out(1, 0.75)',
        })
        .to(arrival, { sewn: 1, duration: 2.2, ease: 'power1.inOut' }, 0.6),
    dispose() {
      stage.stop();
      gsap.killTweensOf(arrival);
      listeners.abort();
      [
        patchGeometry,
        seam,
        stitchGeometry,
        wool,
        thread,
        twill,
        wall.geometry,
        wall.material,
      ].forEach((item) => item.dispose());
      renderer.dispose();
    },
  };
}
