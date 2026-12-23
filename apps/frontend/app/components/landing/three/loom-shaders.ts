/**
 * GLSL for the hero: threads that flow out of the code, and the cloth they weave.
 * Colours go in and come out as sRGB, so both shaders skip three's conversion.
 */

const PATH_LOOKUP = /* glsl */ `
  uniform sampler2D uPath;
  uniform sampler2D uEdge;
  uniform float uPathSamples;
  uniform float uEdgeSamples;
  uniform float uTime;
  uniform vec3 uPointer;
  uniform float uPointerForce;

  // Float textures can't be linearly filtered everywhere, so neighbours are blended by hand.
  vec3 pathSample(float row, float t) {
    float x = clamp(t, 0.0, 1.0) * (uPathSamples - 1.0);
    int i = int(floor(x));
    int j = min(i + 1, int(uPathSamples) - 1);
    return mix(texelFetch(uPath, ivec2(i, int(row)), 0).xyz, texelFetch(uPath, ivec2(j, int(row)), 0).xyz, fract(x));
  }
  vec3 edgeSample(float s) {
    float x = clamp(s, 0.0, 1.0) * (uEdgeSamples - 1.0);
    int i = int(floor(x));
    int j = min(i + 1, int(uEdgeSamples) - 1);
    return mix(texelFetch(uEdge, ivec2(i, 0), 0).xyz, texelFetch(uEdge, ivec2(j, 0), 0).xyz, fract(x));
  }

  vec3 strandPosition(float t, float s, vec2 seed) {
    float loose = 1.0 - smoothstep(0.62, 0.92, t);
    vec3 across = pathSample(1.0, t);
    vec3 p = pathSample(0.0, t) + across * (0.5 - s);
    p.y += sin(t * 7.0 - uTime * 0.8 + s * 2.4) * 0.13 * loose;
    p.z += sin(t * 5.0 - uTime * 0.6 + s * 4.2) * 0.34 * loose;
    p += (vec3(seed, seed.x * seed.y * 4.0) - 0.5) * vec3(0.05, 0.16, 0.5) * loose;
    p.y += sin(t * (16.0 + seed.x * 12.0) + seed.y * 40.0 - uTime * 0.5) * 0.02 * loose;

    vec2 away = p.xy - uPointer.xy;
    float reach = exp(-dot(away, away) * 1.7) * uPointerForce * loose;
    p.xy += normalize(away + 0.0001) * reach * 0.55;
    p.z += reach * 0.5;

    return mix(p, edgeSample(s), smoothstep(0.6, 0.9, t));
  }
`;

export const THREAD_VERTEX = /* glsl */ `
  ${PATH_LOOKUP}
  attribute float aStrand;
  attribute float aBand;
  attribute vec2 aSeed;
  attribute vec3 aColor;
  uniform float uThickness;
  uniform vec3 uShadowOffset;
  varying float vAlong;
  varying float vSide;
  varying float vBand;
  varying float vDepth;
  varying vec2 vSeed;
  varying vec3 vColor;

  void main() {
    float t = position.x;
    vec3 p = strandPosition(t, aStrand, aSeed);
    vec3 q = strandPosition(t + 0.004, aStrand, aSeed);
    // The last sample can't look ahead, so it looks back instead.
    vec3 tangent = t > 0.995 ? p - strandPosition(t - 0.004, aStrand, aSeed) : q - p;
    vec3 side = normalize(cross(normalize(tangent), normalize(cameraPosition - p)));
    float thickness = uThickness * (0.8 + aSeed.y * 0.5);

    vAlong = t;
    vSide = position.y;
    vBand = aBand;
    vSeed = aSeed;
    vColor = aColor;
    vDepth = p.z;
    gl_Position = projectionMatrix * viewMatrix * vec4(p + side * position.y * thickness + uShadowOffset, 1.0);
  }
`;

const THREAD_COMMON = /* glsl */ `
  uniform float uGrow;
  varying float vAlong;
  varying float vSide;
  varying float vBand;
  varying float vDepth;
  varying vec2 vSeed;
  varying vec3 vColor;
`;

export const THREAD_FRAGMENT = /* glsl */ `
  ${THREAD_COMMON}
  uniform float uTime;
  uniform float uFocus;
  uniform float uFocusAmount;
  uniform vec3 uGround;

  void main() {
    if (vAlong > uGrow * 1.12 - vSeed.x * 0.12) discard;

    float tube = sqrt(max(0.0, 1.0 - vSide * vSide));
    float ply = sin(vAlong * 900.0 + vSide * 2.2) * 0.5 + 0.5;
    float light = 0.5 + 0.5 * tube + (vSide * 0.12) - ply * 0.09;
    light *= mix(0.62, 1.08, smoothstep(-1.1, 0.7, vDepth));

    // A glint runs towards the cloth, so the threads read as moving into it.
    float glint = smoothstep(0.93, 1.0, fract(vAlong * 1.3 - uTime * 0.13 + vSeed.x * 3.0));
    vec3 color = vColor * light + glint * tube * 0.28;

    float isOther = 1.0 - step(abs(vBand - uFocus), 0.5);
    color = mix(color, uGround * (0.7 + light * 0.75), isOther * uFocusAmount * 0.86);

    float alpha = 1.0 - smoothstep(1.0 - fwidth(vSide) * 1.2, 1.0, abs(vSide));
    gl_FragColor = vec4(color, alpha);
  }
`;

/** Many faint strands add up to a soft shadow that is darkest where the ribbon folds. */
export const THREAD_SHADOW_FRAGMENT = /* glsl */ `
  ${THREAD_COMMON}
  void main() {
    if (vAlong > uGrow * 1.12 - vSeed.x * 0.12) discard;
    gl_FragColor = vec4(0.0, 0.07, 0.05, 0.055 * (1.0 - smoothstep(0.9, 1.0, vAlong)) * (1.0 - vSide * vSide));
  }
`;

export const CLOTH_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const CLOTH_FRAGMENT = /* glsl */ `
  uniform sampler2D uPrint;
  uniform float uWeave;
  uniform float uFocus;
  uniform float uFocusAmount;
  uniform float uBandEnds[BANDS];
  uniform vec3 uBandColors[BANDS];
  uniform vec3 uInk;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorld;

  const vec2 THREADS = vec2(150.0, 200.0);

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

  void main() {
    float down = 1.0 - vUv.y;
    vec2 cell = vUv * THREADS;
    vec2 id = floor(cell);
    vec2 f = fract(cell) - 0.5;

    vec3 bandColor = uBandColors[0];
    float band = 0.0;
    for (int i = 0; i < BANDS - 1; i++) {
      if (down > uBandEnds[i]) { bandColor = uBandColors[i + 1]; band = float(i + 1); }
    }

    // The cloth is woven row by row; ahead of the front only the bare warp hangs.
    float front = uWeave * 1.16 - down - hash(id.y) * 0.03 - abs(vUv.x - 0.5) * 0.05;
    float woven = smoothstep(0.0, 0.006, front);
    float printed = smoothstep(0.05, 0.13, front);
    float warpLine = 1.0 - smoothstep(0.1, 0.3, abs(f.x));
    float warpShown = warpLine * smoothstep(-0.55, 0.0, front) * step(0.001, uWeave) * 0.45;
    float alpha = max(woven, warpShown);
    if (alpha < 0.02) discard;

    vec3 normal = normalize(gl_FrontFacing ? vNormal : -vNormal);

    // Over-under relief, faded out once a thread is smaller than a pixel or two.
    float over = mod(id.x + id.y, 2.0);
    float relief = mix(cos(f.x * 6.283) * 0.5 + 0.5, cos(f.y * 6.283) * 0.5 + 0.5, over);
    float detail = 1.0 - smoothstep(0.22, 0.55, max(fwidth(cell.x), fwidth(cell.y)));
    float weave = mix(1.0, 0.8 + relief * 0.26, detail);

    vec3 chalk = vec3(0.975, 0.985, 0.96);
    vec3 color = chalk;

    // Coloured threads run in from the left edge, each for its own length, then turn to white.
    float run = 0.05 + hash(id.y + 7.0) * 0.085;
    float dyed = 1.0 - smoothstep(run - 0.02, run + 0.01, vUv.x);
    float fresh = 1.0 - smoothstep(0.0, 0.1, front);
    color = mix(color, bandColor, max(dyed, fresh * 0.9));

    float isFocused = step(abs(band - uFocus), 0.5) * uFocusAmount;
    color = mix(color, mix(chalk, bandColor, 0.62), isFocused * (1.0 - dyed));

    float ink = (1.0 - texture2D(uPrint, vUv).r) * printed;
    color = mix(color, uInk, ink * (gl_FrontFacing ? 0.95 : 0.14) * (0.9 + 0.1 * relief));
    color = mix(color, chalk * 0.9, (1.0 - woven));

    vec3 toLight = normalize(vec3(-0.55, 0.62, 0.72));
    vec3 toEye = normalize(cameraPosition - vWorld);
    float diffuse = dot(normal, toLight);
    float shade = 0.36 + 0.78 * smoothstep(-0.35, 1.0, diffuse);
    float sheen = pow(1.0 - max(dot(normal, toEye), 0.0), 3.0) * 0.22;
    color = color * shade * weave + sheen * vec3(0.8, 1.0, 0.9);

    gl_FragColor = vec4(color, alpha);
  }
`;
