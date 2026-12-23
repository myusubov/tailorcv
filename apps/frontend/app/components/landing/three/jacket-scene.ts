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
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  Scene,
  ShadowMaterial,
  Shape,
  ShapePath,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

import { gsap } from '../gsap';
import { createStage, isWebglAvailable } from './stage';

// The two halves of the TailorCV jacket mark, from public/brand/tailorcv-mark-primary.svg.
const MARK_PATHS = [
  'M346 282H439L603 378V483H418V557L552 616V972L374 865C367 861 363 854 363 846V606L317 566C309 559 304 549 304 539V327C304 302 323 282 346 282Z',
  'M908 282H787L632 378V483H816V557L684 616V972L879 865C886 861 890 854 890 846V606L936 566C944 559 949 549 949 539V327C949 302 931 282 908 282Z',
];
const MARK_CENTRE = { x: 626.5, y: 627 };
const MARK_SCALE = 0.01;
const DEPTH = 0.75;
const BEVEL = 0.16;
const STITCH_INSET = 0.24;
const STITCH_SPACING = 0.205;

const REST = { x: 0.1, y: -0.42 };

/** Reads the SVG path as a shape centred on the origin, with y pointing up. */
function toShape(path: string) {
  const { paths } = new SVGLoader().parse(
    `<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`,
  );
  const points = (paths[0] as ShapePath).subPaths[0]
    .getPoints(10)
    .map(
      ({ x, y }) =>
        new Vector2(
          (x - MARK_CENTRE.x) * MARK_SCALE,
          (MARK_CENTRE.y - y) * MARK_SCALE,
        ),
    );
  return new Shape(points);
}

/** Evenly spaced points just inside the outline, each with the direction the seam runs in. */
function getStitches(shape: Shape) {
  const outline = shape.getPoints();
  const count = Math.round(shape.getLength() / STITCH_SPACING);
  const points = shape.getSpacedPoints(count);
  const isClockwise =
    outline.reduce((area, point, index) => {
      const next = outline[(index + 1) % outline.length];
      return area + (next.x - point.x) * (next.y + point.y);
    }, 0) > 0;

  return points.flatMap((point, index) => {
    const next = points[(index + 1) % points.length];
    const direction = next.clone().sub(point);
    if (direction.length() < STITCH_SPACING * 0.5) return [];
    direction.normalize();
    const inward = isClockwise
      ? new Vector2(direction.y, -direction.x)
      : new Vector2(-direction.y, direction.x);
    const position = point.clone().addScaledVector(inward, STITCH_INSET);
    // Near a corner the inset point can land too close to the other side; the seam simply skips it.
    const isCrowded = outline.some((corner, cornerIndex) => {
      const end = outline[(cornerIndex + 1) % outline.length];
      const side = end.clone().sub(corner);
      const along = MathUtils.clamp(
        position.clone().sub(corner).dot(side) / (side.lengthSq() || 1),
        0,
        1,
      );
      return (
        position.distanceTo(corner.clone().addScaledVector(side, along)) <
        STITCH_INSET * 0.9
      );
    });
    return isCrowded
      ? []
      : [{ position, angle: Math.atan2(direction.y, direction.x) }];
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

interface JacketOptions {
  canvas: HTMLCanvasElement;
  isStill: boolean;
}

export type JacketScene = NonNullable<ReturnType<typeof createJacketScene>>;

/** Builds the closing scene: the logo as a sewn wool jacket that can be spun. Returns null without WebGL. */
export function createJacketScene({ canvas, isStill }: JacketOptions) {
  if (!isWebglAvailable()) return null;

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 1, 60);

  const jacket = new Group();
  scene.add(jacket);

  const twill = createTwill();
  const wool = new MeshPhysicalMaterial({
    color: '#067a57',
    roughness: 0.92,
    sheen: 1,
    sheenColor: '#7fe3b4',
    sheenRoughness: 0.45,
    bumpMap: twill,
    bumpScale: 1.5,
  });
  const thread = new MeshStandardMaterial({ color: '#fff4c2', roughness: 0.7 });
  const stitchGeometry = new CapsuleGeometry(0.026, 0.1, 4, 8);

  const matrix = new Matrix4();
  const lay = new Quaternion();
  const axis = new Vector3(0, 0, 1);
  const unit = new Vector3(1, 1, 1);
  const halves = MARK_PATHS.map((path) => {
    const shape = toShape(path);
    const geometry = new ExtrudeGeometry(shape, {
      depth: DEPTH,
      bevelEnabled: true,
      bevelSize: BEVEL * 0.5,
      bevelOffset: -BEVEL * 0.5,
      bevelThickness: BEVEL,
      bevelSegments: 8,
      curveSegments: 10,
    });
    geometry.translate(0, 0, -DEPTH / 2);
    const body = new Mesh(geometry, wool);
    body.castShadow = true;
    body.receiveShadow = true;

    const stitches = getStitches(shape);
    const seam = new InstancedMesh(stitchGeometry, thread, stitches.length * 2);
    [1, -1].forEach((face, faceIndex) => {
      stitches.forEach(({ position, angle }, index) => {
        lay.setFromAxisAngle(axis, angle - Math.PI / 2);
        matrix.compose(
          new Vector3(
            position.x,
            position.y,
            face * (DEPTH / 2 + BEVEL + 0.004),
          ),
          lay,
          unit,
        );
        seam.setMatrixAt(index + faceIndex * stitches.length, matrix);
      });
    });

    const half = new Group();
    half.add(body, seam);
    jacket.add(half);
    return { group: half, geometry, seam };
  });

  const key = new DirectionalLight('#fffbe8', 3.4);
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
  const rim = new DirectionalLight('#ffe680', 1.8);
  rim.position.set(6, 2, -3);
  scene.add(key, rim, new HemisphereLight('#fff8dc', '#c99a00', 1.5));

  const wall = new Mesh(
    new PlaneGeometry(60, 40),
    new ShadowMaterial({ opacity: 0.26, color: '#5a3d00' }),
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

  const joining = { value: isStill ? 1 : 0 };
  const draw = () => {
    const apart = 1 - joining.value;
    halves.forEach(({ group }, index) => {
      const side = index === 0 ? -1 : 1;
      group.position.set(side * apart * 3.4, side * apart * 0.7, apart * 1.6);
      group.rotation.set(apart * 0.5, side * apart * -1.1, side * apart * 0.35);
    });
    jacket.rotation.set(spin.x, spin.y, 0);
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
      // Keeps the whole jacket in frame however narrow the canvas gets.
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
    /** Brings the two halves together into the logo; until then they hang apart. */
    join: () =>
      gsap.to(joining, {
        value: 1,
        duration: 1.7,
        ease: 'elastic.out(1, 0.75)',
      }),
    dispose() {
      stage.stop();
      gsap.killTweensOf(joining);
      listeners.abort();
      halves.forEach(({ geometry, seam }) => {
        geometry.dispose();
        seam.dispose();
      });
      [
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
