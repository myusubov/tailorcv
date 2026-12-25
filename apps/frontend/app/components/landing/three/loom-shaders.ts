/**
 * GLSL for the hero: threads that run out of the file tags, and the cloth they weave.
 * Colours go in and come out as sRGB, so both shaders skip three's conversion.
 */

const STRAND = /* glsl */ `
  uniform sampler2D uEdge;
  uniform float uEdgeSamples;
  uniform vec3 uOrigins[BANDS];
  uniform float uTime;
  uniform vec3 uPointer;
  uniform float uPointerForce;

  // Float textures can't be linearly filtered everywhere, so neighbours are blended by hand.
  vec3 edgeSample(float s) {
    float x = clamp(s, 0.0, 1.0) * (uEdgeSamples - 1.0);
    int i = int(floor(x));
    int j = min(i + 1, int(uEdgeSamples) - 1);
    return mix(texelFetch(uEdge, ivec2(i, 0), 0).xyz, texelFetch(uEdge, ivec2(j, 0), 0).xyz, fract(x));
  }

  // A thread leaves its file tag in a tight bundle and fans out to its own row of the cloth.
  vec3 strandPosition(float t, float s, float fan, float band, vec2 seed) {
    vec3 end = edgeSample(s);
    vec3 origin = uOrigins[int(band + 0.5)];
    origin.y -= fan * 0.12;
    float reach = (end.x - origin.x) * 0.55;
    vec3 leave = origin + vec3(reach, 0.0, 0.25);
    vec3 arrive = end - vec3(reach, 0.0, -0.1);
    float u = 1.0 - t;
    vec3 p = u * u * u * origin + 3.0 * u * u * t * leave + 3.0 * u * t * t * arrive + t * t * t * end;

    float loose = sin(t * 3.14159);
    p.y += sin(t * 5.0 - uTime * 0.9 + s * 9.0) * 0.035 * loose;
    p.z += sin(t * 4.0 - uTime * 0.7 + seed.x * 6.0) * 0.12 * loose;

    vec2 away = p.xy - uPointer.xy;
    float push = exp(-dot(away, away) * 5.0) * uPointerForce * loose;
    p.xy += normalize(away + 0.0001) * push * 0.22;
    return p;
  }
`;

export const THREAD_VERTEX = /* glsl */ `
  ${STRAND}
  attribute float aStrand;
  attribute float aFan;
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
    vec3 p = strandPosition(t, aStrand, aFan, aBand, aSeed);
    vec3 q = strandPosition(t + 0.004, aStrand, aFan, aBand, aSeed);
    // The last sample can't look ahead, so it looks back instead.
    vec3 tangent = t > 0.995 ? p - strandPosition(t - 0.004, aStrand, aFan, aBand, aSeed) : q - p;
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
    float ply = sin(vAlong * 260.0 + vSide * 2.2) * 0.5 + 0.5;
    float light = 0.5 + 0.5 * tube + (vSide * 0.12) - ply * 0.09;
    light *= mix(0.62, 1.08, smoothstep(-1.1, 0.7, vDepth));

    // A glint runs towards the cloth, so the threads read as moving into it.
    float glint = smoothstep(0.93, 1.0, fract(vAlong * 0.8 - uTime * 0.22 + vSeed.x * 3.0));
    vec3 color = vColor * light + glint * tube * 0.28;

    float isOther = 1.0 - step(abs(vBand - uFocus), 0.5);
    // Kept below 1, so a faded thread stays slightly darker than the light mat behind it.
    color = mix(color, uGround * (0.72 + light * 0.2), isOther * uFocusAmount * 0.86);

    float alpha = 1.0 - smoothstep(1.0 - fwidth(vSide) * 1.2, 1.0, abs(vSide));
    gl_FragColor = vec4(color, alpha);
  }
`;

/** Faint, widened copies of the threads that add up to a soft shadow. */
export const THREAD_SHADOW_FRAGMENT = /* glsl */ `
  ${THREAD_COMMON}
  void main() {
    if (vAlong > uGrow * 1.12 - vSeed.x * 0.12) discard;
    gl_FragColor = vec4(0.17, 0.06, 0.15, 0.1 * (1.0 - smoothstep(0.9, 1.0, vAlong)) * (1.0 - vSide * vSide));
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
    float weave = mix(1.0, 0.88 + relief * 0.2, detail);

    vec3 chalk = vec3(1.0, 0.995, 0.99);
    vec3 color = chalk;

    // Coloured threads run in from the left edge, each for its own length, then turn to white.
    float run = 0.05 + hash(id.y + 7.0) * 0.085;
    float dyed = 1.0 - smoothstep(run - 0.02, run + 0.01, vUv.x);
    float fresh = 1.0 - smoothstep(0.0, 0.1, front);
    color = mix(color, bandColor, max(dyed, fresh * 0.9));

    float isFocused = step(abs(band - uFocus), 0.5) * uFocusAmount;
    color = mix(color, mix(chalk, bandColor, 0.3), isFocused * (1.0 - dyed));

    float ink = (1.0 - texture2D(uPrint, vUv).r) * printed;
    color = mix(color, uInk, ink * (gl_FrontFacing ? 0.95 : 0.14) * (0.9 + 0.1 * relief));
    color = mix(color, mix(chalk, uInk, 0.35), (1.0 - woven));

    vec3 toLight = normalize(vec3(-0.55, 0.62, 0.72));
    vec3 toEye = normalize(cameraPosition - vWorld);
    float diffuse = dot(normal, toLight);
    float shade = 0.42 + 0.76 * smoothstep(-0.35, 1.0, diffuse);
    float sheen = pow(1.0 - max(dot(normal, toEye), 0.0), 3.0) * 0.22;
    color = color * shade * weave + sheen * vec3(1.0, 0.9, 0.96);

    gl_FragColor = vec4(color, alpha);
  }
`;
