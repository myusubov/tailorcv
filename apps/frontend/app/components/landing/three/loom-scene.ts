import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  FloatType,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';

import { gsap } from '../gsap';
import { getBandStart, THREAD_BANDS } from '../landing-content';
import {
  CLOTH_COLUMNS,
  CLOTH_HEIGHT,
  CLOTH_ROWS,
  CLOTH_WIDTH,
  createCloth,
  PIN_COLUMNS,
  type PinId,
} from './cloth';
import {
  CLOTH_FRAGMENT,
  CLOTH_VERTEX,
  THREAD_FRAGMENT,
  THREAD_SHADOW_FRAGMENT,
  THREAD_VERTEX,
} from './loom-shaders';
import { drawResumePrint } from './resume-print';
import { createStage, hexToVector, isWebglAvailable } from './stage';

/** One world unit is 100 CSS pixels at z = 0, so the scene can follow DOM boxes exactly. */
const UNIT = 100;
const CAMERA_DISTANCE = 17;
const THREAD_SEGMENTS = 90;
const REPIN_DELAY = 4.5;
const SHADOW_OPACITY = 0.24;

interface LoomOptions {
  canvas: HTMLCanvasElement;
  /** The box in the page layout that the cloth fills. */
  anchor: HTMLElement;
  /** One element per thread band; the band's threads start at it. */
  tags: HTMLElement[];
  fontFamily: string;
  isStill: boolean;
}

export type LoomScene = NonNullable<ReturnType<typeof createLoomScene>>;

/**
 * Builds the hero scene: threads that run from the file tags and weave themselves into a cloth
 * resume. Returns null when WebGL is unavailable.
 */
export function createLoomScene({
  canvas,
  anchor,
  tags,
  fontFamily,
  isStill,
}: LoomOptions) {
  if (!isWebglAvailable()) return null;

  const isSmall = window.matchMedia('(max-width: 1023px)').matches;
  const strandCount = isSmall ? 34 : 50;

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isSmall ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 1, 60);
  camera.position.z = CAMERA_DISTANCE;

  // Cloth ---------------------------------------------------------------
  const cloth = createCloth();
  const clothGroup = new Group();
  scene.add(clothGroup);

  const clothGeometry = new BufferGeometry();
  const positionAttribute = new BufferAttribute(cloth.position, 3);
  positionAttribute.setUsage(DynamicDrawUsage);
  clothGeometry.setAttribute('position', positionAttribute);
  clothGeometry.setAttribute('uv', new BufferAttribute(cloth.uv, 2));
  clothGeometry.setIndex(cloth.indices);

  const bandColors = THREAD_BANDS.map((band) => hexToVector(band.color));
  const focus = { band: 0, amount: 0 };
  const shared = {
    uFocus: { value: 0 },
    uFocusAmount: { value: 0 },
  };
  const clothUniforms = {
    ...shared,
    uPrint: { value: new CanvasTexture(document.createElement('canvas')) },
    uWeave: { value: 0 },
    uBandEnds: { value: THREAD_BANDS.map((band) => band.end) },
    uBandColors: { value: bandColors },
    uInk: { value: hexToVector('#2b1026') },
  };
  const clothMaterial = new ShaderMaterial({
    defines: { BANDS: THREAD_BANDS.length },
    uniforms: clothUniforms,
    vertexShader: CLOTH_VERTEX,
    fragmentShader: CLOTH_FRAGMENT,
    side: DoubleSide,
    transparent: true,
  });
  const clothMesh = new Mesh(clothGeometry, clothMaterial);
  clothMesh.frustumCulled = false;
  clothMesh.castShadow = true;
  clothMesh.renderOrder = 2;
  clothGroup.add(clothMesh);

  // Pins ----------------------------------------------------------------
  const headGeometry = new SphereGeometry(0.085, 32, 24);
  const needleGeometry = new CylinderGeometry(0.011, 0.006, 0.5, 10);
  const headMaterial = new MeshPhysicalMaterial({
    color: '#d9481f',
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
  });
  const needleMaterial = new MeshStandardMaterial({
    color: '#e8e0e4',
    metalness: 0.7,
    roughness: 0.25,
  });
  const pins = PIN_COLUMNS.map((column, id) => {
    const pin = new Group();
    const head = new Mesh(headGeometry, headMaterial);
    const needle = new Mesh(needleGeometry, needleMaterial);
    head.castShadow = true;
    needle.rotation.x = Math.PI / 2;
    needle.position.z = -0.27;
    pin.add(head, needle);
    // A generous invisible target, since the head alone is about 15 pixels wide.
    const target = new Mesh(new SphereGeometry(0.2, 8, 8));
    target.visible = false;
    target.userData.pin = id;
    pin.add(target);
    pin.position.set(
      (column / (CLOTH_COLUMNS - 1) - 0.5) * CLOTH_WIDTH,
      CLOTH_HEIGHT / 2 - 0.02,
      0.2,
    );
    pin.rotation.set(0.35, id === 1 ? 0 : id === 0 ? 0.3 : -0.3, 0);
    pin.scale.setScalar(0);
    clothGroup.add(pin);
    return { group: pin, target, rest: pin.position.clone() };
  });

  // Light and the mat that catches the shadow ---------------------------
  const key = new DirectionalLight('#ffffff', 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 7;
  key.shadow.bias = -0.002;
  const fill = new DirectionalLight('#f3d3e4', 1.1);
  fill.position.set(6, -2, 8);
  scene.add(key, key.target, fill);

  const mat = new Mesh(
    new PlaneGeometry(60, 40),
    new ShadowMaterial({
      opacity: 0,
      color: '#2b1026',
      depthWrite: false,
    }),
  );
  mat.position.z = -0.85;
  mat.receiveShadow = true;
  mat.renderOrder = -2;
  scene.add(mat);

  // Threads -------------------------------------------------------------
  const edgeData = new Float32Array(CLOTH_ROWS * 4);
  const edgeTexture = new DataTexture(
    edgeData,
    CLOTH_ROWS,
    1,
    RGBAFormat,
    FloatType,
  );
  const threadUniforms = {
    ...shared,
    uEdge: { value: edgeTexture },
    uOrigins: { value: THREAD_BANDS.map(() => new Vector3()) },
    uEdgeSamples: { value: CLOTH_ROWS },
    uTime: { value: 0 },
    uGrow: { value: 0 },
    uPointer: { value: new Vector3(99, 99, 0) },
    uPointerForce: { value: 0 },
    uThickness: { value: isSmall ? 0.013 : 0.017 },
    uShadowOffset: { value: new Vector3() },
    // Must match --landing-mat in globals.css.
    uGround: { value: hexToVector('#f5ece9') },
  };

  const threadGeometry = new InstancedBufferGeometry();
  threadGeometry.instanceCount = strandCount;
  const strip = new Float32Array((THREAD_SEGMENTS + 1) * 2 * 3);
  const stripIndex: number[] = [];
  for (let i = 0; i <= THREAD_SEGMENTS; i += 1) {
    strip.set([i / THREAD_SEGMENTS, -1, 0, i / THREAD_SEGMENTS, 1, 0], i * 6);
    if (i < THREAD_SEGMENTS) {
      const a = i * 2;
      stripIndex.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }
  threadGeometry.setAttribute('position', new BufferAttribute(strip, 3));
  threadGeometry.setIndex(stripIndex);

  const strands = new Float32Array(strandCount);
  const fans = new Float32Array(strandCount);
  const bands = new Float32Array(strandCount);
  const seeds = new Float32Array(strandCount * 2);
  const colors = new Float32Array(strandCount * 3);
  for (let i = 0; i < strandCount; i += 1) {
    const s = (i + 0.5) / strandCount;
    const band = Math.max(
      0,
      THREAD_BANDS.findIndex(({ end }) => s <= end),
    );
    const tone = 0.84 + Math.random() * 0.2;
    strands[i] = s;
    bands[i] = band;
    const start = getBandStart(band);
    fans[i] = (s - start) / (THREAD_BANDS[band].end - start) - 0.5;
    seeds.set([Math.random(), Math.random()], i * 2);
    colors.set(
      bandColors[band].toArray().map((channel) => Math.min(1, channel * tone)),
      i * 3,
    );
  }
  threadGeometry.setAttribute(
    'aStrand',
    new InstancedBufferAttribute(strands, 1),
  );
  threadGeometry.setAttribute('aFan', new InstancedBufferAttribute(fans, 1));
  threadGeometry.setAttribute('aBand', new InstancedBufferAttribute(bands, 1));
  threadGeometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 2));
  threadGeometry.setAttribute(
    'aColor',
    new InstancedBufferAttribute(colors, 3),
  );

  const threadMaterial = new ShaderMaterial({
    defines: { BANDS: THREAD_BANDS.length },
    uniforms: threadUniforms,
    vertexShader: THREAD_VERTEX,
    fragmentShader: THREAD_FRAGMENT,
    side: DoubleSide,
    alphaToCoverage: true,
  });
  const threads = new Mesh(threadGeometry, threadMaterial);
  threads.frustumCulled = false;

  const threadShadowMaterial = new ShaderMaterial({
    defines: { BANDS: THREAD_BANDS.length },
    uniforms: {
      ...threadUniforms,
      uThickness: { value: 0.05 },
      uShadowOffset: { value: new Vector3(0.08, -0.14, -0.3) },
    },
    vertexShader: THREAD_VERTEX,
    fragmentShader: THREAD_SHADOW_FRAGMENT,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const threadShadow = new Mesh(threadGeometry, threadShadowMaterial);
  threadShadow.frustumCulled = false;
  threadShadow.renderOrder = -1;
  scene.add(threadShadow, threads);

  const edgePoint = new Vector3();
  const updateEdge = () => {
    for (let row = 0; row < CLOTH_ROWS; row += 1) {
      edgePoint
        .fromArray(cloth.position, row * CLOTH_COLUMNS * 3)
        .applyMatrix4(clothGroup.matrixWorld)
        .toArray(edgeData, row * 4);
    }
    edgeTexture.needsUpdate = true;
  };

  // Layout --------------------------------------------------------------
  let width = 1;
  let height = 1;
  const layout = () => {
    const box = canvas.getBoundingClientRect();
    const slot = anchor.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    width = box.width;
    height = box.height;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov =
      (Math.atan(height / UNIT / 2 / CAMERA_DISTANCE) * 360) / Math.PI;
    camera.updateProjectionMatrix();

    const scale = slot.width / UNIT / CLOTH_WIDTH;
    clothGroup.scale.setScalar(scale);
    clothGroup.position.set(
      (slot.left + slot.width / 2 - box.left - width / 2) / UNIT,
      (box.top + height / 2 - slot.top - slot.height / 2) / UNIT,
      0,
    );
    clothGroup.updateMatrixWorld(true);

    const { x, y } = clothGroup.position;
    key.position.set(x - 4.5, y + 5.5, 9);
    key.target.position.set(x, y, 0);
    const reach = scale * CLOTH_HEIGHT;
    Object.assign(key.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: 1,
      far: 30,
    });
    key.shadow.camera.updateProjectionMatrix();

    const slotTop = height / 2 - (slot.top - box.top);
    // Not the canvas width: it leaves out the scrollbar, which the CSS breakpoint counts.
    const hasSideTags = window.matchMedia('(min-width: 1024px)').matches;
    tags.forEach((tag, band) => {
      const origin = threadUniforms.uOrigins.value[band];
      if (!hasSideTags) {
        // Here the tags sit under the cloth as a key, and threads come in from the screen edge.
        const middle = (getBandStart(band) + THREAD_BANDS[band].end) / 2;
        origin.set(
          -width / UNIT / 2 - 0.1,
          (slotTop - middle * slot.height) / UNIT,
          0,
        );
        return;
      }
      // Offsets ignore the tag's entrance transform, which a bounding box would include.
      const parent = tag.offsetParent?.getBoundingClientRect() ?? box;
      const left = parent.left - box.left + tag.offsetLeft;
      const top = parent.top - box.top + tag.offsetTop;
      origin.set(
        (left + tag.offsetWidth - 4 - width / 2) / UNIT,
        (height / 2 - top - tag.offsetHeight / 2) / UNIT,
        0,
      );
    });
    updateEdge();
  };

  // Weaving -------------------------------------------------------------
  let entrance: gsap.core.Timeline | null = null;
  const weave = (isFirst: boolean) => {
    entrance?.kill();
    cloth.reset();
    clothUniforms.uWeave.value = 0;
    entrance = gsap
      .timeline()
      .to(
        threadUniforms.uGrow,
        { value: 1, duration: 1.5, ease: 'power2.inOut' },
        isFirst ? 0.7 : 0,
      )
      .to(
        clothUniforms.uWeave,
        { value: 1, duration: 2.5, ease: 'power1.inOut' },
        isFirst ? 1.8 : 1.1,
      )
      .to(
        pins.map((pin) => pin.group.scale),
        {
          x: 1,
          y: 1,
          z: 1,
          duration: 0.5,
          stagger: 0.1,
          ease: 'back.out(2.2)',
        },
        isFirst ? 1.75 : 1,
      );
  };

  let repin: gsap.core.Tween | null = null;
  const pullPin = (id: PinId) => {
    const { group, rest } = pins[id];
    cloth.pull(id);
    gsap.killTweensOf([group.position, group.scale]);
    gsap
      .timeline()
      .to(group.position, {
        z: rest.z + 1.6,
        y: rest.y + 0.5,
        duration: 0.45,
        ease: 'power3.out',
      })
      .to(
        group.scale,
        { x: 0, y: 0, z: 0, duration: 0.25, ease: 'power2.in' },
        0.3,
      );

    // While any pin still holds, the missing ones go back in. With none left the
    // cloth falls away and is woven again instead.
    repin?.kill();
    repin = gsap.delayedCall(REPIN_DELAY, putPinsBack);
  };
  const putPinsBack = () => {
    if (cloth.pinnedCount() === 0) return;
    pins.forEach(({ group, rest }, id) => {
      if (cloth.isPinned(id as PinId)) return;
      cloth.putBack(id as PinId);
      gsap.to(group.position, {
        x: rest.x,
        y: rest.y,
        z: rest.z,
        duration: 0.4,
        delay: 0.75,
        ease: 'power3.in',
      });
      gsap.to(group.scale, { x: 1, y: 1, z: 1, duration: 0.3, delay: 0.7 });
    });
  };

  // Pointer -------------------------------------------------------------
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const local = new Vector3();
  const lastBrush = new Vector2();
  let grabDepth = 0;

  const aim = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    raycaster.setFromCamera(pointer, camera);
  };
  const pointAtDepth = (z: number, out: Vector3) => {
    const { origin, direction } = raycaster.ray;
    return out
      .copy(direction)
      .multiplyScalar((z - origin.z) / direction.z)
      .add(origin);
  };
  const hit = () => {
    if (clothUniforms.uWeave.value < 0.98) return null;
    const pin = pins.find(
      ({ target }, id) =>
        cloth.isPinned(id as PinId) &&
        raycaster.intersectObject(target).length > 0,
    );
    if (pin)
      return { kind: 'pin' as const, id: pin.target.userData.pin as PinId };
    clothGeometry.computeBoundingSphere();
    const [first] = raycaster.intersectObject(clothMesh);
    return first ? { kind: 'cloth' as const, point: first.point } : null;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    aim(event);
    const found = hit();
    if (!found) return;
    if (found.kind === 'pin') {
      pullPin(found.id);
      return;
    }
    grabDepth = found.point.z;
    clothGroup.worldToLocal(local.copy(found.point));
    cloth.grabAt(local.x, local.y, local.z);
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  };
  const onPointerEnd = () => {
    cloth.release();
    canvas.style.cursor = '';
  };
  const onPointerMove = (event: PointerEvent) => {
    // A context menu can swallow the pointerup.
    if (cloth.isGrabbed && event.buttons === 0) onPointerEnd();
    aim(event);
    pointAtDepth(0, threadUniforms.uPointer.value);
    threadUniforms.uPointerForce.value = Math.min(
      1,
      threadUniforms.uPointerForce.value + 0.12,
    );

    if (cloth.isGrabbed) {
      clothGroup.worldToLocal(pointAtDepth(grabDepth + 0.55, local));
      cloth.moveGrab(local.x, local.y, local.z);
      return;
    }
    clothGroup.worldToLocal(pointAtDepth(0, local));
    const speed = Math.hypot(local.x - lastBrush.x, local.y - lastBrush.y);
    lastBrush.set(local.x, local.y);
    if (speed < 0.8)
      cloth.brush(local.x, local.y, Math.min(0.02, speed * 0.05));
    if (event.pointerType === 'mouse') {
      const found = hit();
      canvas.style.cursor = found
        ? found.kind === 'pin'
          ? 'pointer'
          : 'grab'
        : '';
    }
  };

  const listeners = new AbortController();
  if (!isStill) {
    const { signal } = listeners;
    canvas.addEventListener('pointerdown', onPointerDown, { signal });
    canvas.addEventListener('pointermove', onPointerMove, { signal });
    canvas.addEventListener('pointerup', onPointerEnd, { signal });
    canvas.addEventListener('pointercancel', onPointerEnd, { signal });
  }

  // Frames --------------------------------------------------------------
  const draw = () => {
    // The shadow fills in as the cloth is woven, since bare warp barely casts one.
    mat.material.opacity = SHADOW_OPACITY * clothUniforms.uWeave.value;
    positionAttribute.needsUpdate = true;
    clothGeometry.computeVertexNormals();
    updateEdge();
    renderer.render(scene, camera);
  };

  const stage = createStage({
    canvas,
    isStill,
    onLayout: layout,
    onFrame: (delta) => {
      threadUniforms.uTime.value += delta;
      threadUniforms.uPointerForce.value *= Math.exp(-delta * 1.4);
      shared.uFocusAmount.value +=
        (focus.amount - shared.uFocusAmount.value) * Math.min(1, delta * 9);
      cloth.advance(delta, 1.25);

      if (cloth.pinnedCount() === 0 && cloth.centreY() < -CLOTH_HEIGHT * 2.4) {
        threadUniforms.uGrow.value = 0;
        pins.forEach(({ group, rest }) => {
          group.position.copy(rest);
          group.scale.setScalar(0);
        });
        weave(false);
      }
      draw();
    },
    onStillFrame: () => {
      threadUniforms.uGrow.value = 1;
      clothUniforms.uWeave.value = 1;
      pins.forEach(({ group }) => group.scale.setScalar(1));
      shared.uFocusAmount.value = focus.amount;
      draw();
    },
  });

  let isDisposed = false;
  void drawResumePrint(fontFamily).then((print) => {
    if (isDisposed) return;
    clothUniforms.uPrint.value.dispose();
    const texture = new CanvasTexture(print);
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    clothUniforms.uPrint.value = texture;
    if (!isStill) weave(true);
    stage.start();
  });

  return {
    /** Lights up the threads and resume lines that came from one file. */
    setFocus(band: number | null) {
      if (band !== null) shared.uFocus.value = band;
      focus.amount = band === null ? 0 : 1;
      if (isStill) stage.redraw();
    },
    dispose() {
      isDisposed = true;
      stage.stop();
      entrance?.kill();
      repin?.kill();
      listeners.abort();
      [
        clothGeometry,
        threadGeometry,
        headGeometry,
        needleGeometry,
        mat.geometry,
      ].forEach((item) => item.dispose());
      [
        clothMaterial,
        threadMaterial,
        threadShadowMaterial,
        headMaterial,
        needleMaterial,
        mat.material,
      ].forEach((item) => item.dispose());
      [edgeTexture, clothUniforms.uPrint.value].forEach((item) =>
        item.dispose(),
      );
      renderer.dispose();
    },
  };
}
