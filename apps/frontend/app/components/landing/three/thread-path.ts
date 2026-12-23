import { CatmullRomCurve3, Vector3 } from 'three';

export const PATH_SAMPLES = 160;

interface ThreadPathOptions {
  /** RGBA texture data: row 0 holds the ribbon's centre line, row 1 the direction it spreads in. */
  target: Float32Array;
  halfWidth: number;
  halfHeight: number;
  cloth: { left: number; y: number; height: number };
  isSmall: boolean;
}

/** Works out the ribbon's route from the edge of the hero to the left edge of the cloth. */
export function getThreadPath({
  target,
  halfWidth,
  halfHeight,
  cloth,
  isSmall,
}: ThreadPathOptions) {
  const { left, y, height } = cloth;
  // The gap between the text and the cloth shrinks with the window, and the ribbon has to fit in it.
  const gap = Math.min(1, halfWidth / 7.2);
  // On short screens the text reaches further down, so the ribbon starts lower.
  const drop = Math.max(0, Math.min(0.75, 4.1 - halfHeight));
  const points = isSmall
    ? [
        new Vector3(-halfWidth - 1, y - height * 0.3, -0.5),
        new Vector3(-halfWidth - 0.1, y - height * 0.16, 0.3),
        new Vector3(left - 0.5, y - height * 0.02, 0.1),
        new Vector3(left, y, 0),
      ]
    : [
        new Vector3(-halfWidth - 1.2, -halfHeight + 0.7 - drop, -0.6),
        new Vector3(-halfWidth * 0.6, -halfHeight + 0.3 - drop * 0.7, 0.4),
        new Vector3(left - 3 * gap, -halfHeight + 0.6, -0.5),
        new Vector3(left - 1.95 * gap, y - height * 0.2, 0.6),
        new Vector3(left - 1.35 * gap, y + height * 0.02, 0.1),
        new Vector3(left, y, 0),
      ];
  const curve = new CatmullRomCurve3(points, false, 'centripetal');
  const centre = new Vector3();
  const tangent = new Vector3();

  for (let i = 0; i < PATH_SAMPLES; i += 1) {
    const t = i / (PATH_SAMPLES - 1);
    curve.getPoint(t, centre);
    curve.getTangent(t, tangent);

    // One full twist on the way, so the ribbon folds over itself and shows its edge.
    const turn = (1 - t) * Math.PI * (isSmall ? 0.35 : 2.15);
    const spread = isSmall
      ? height * (0.55 + 0.45 * t)
      : 0.95 + Math.sin(t * Math.PI * 1.7) * 0.3 + t ** 3 * (height - 1.1);
    const flat = Math.hypot(tangent.x, tangent.y) || 1;
    const cos = Math.cos(turn) * spread;

    centre.toArray(target, i * 4);
    target[(PATH_SAMPLES + i) * 4] = (-tangent.y / flat) * cos;
    target[(PATH_SAMPLES + i) * 4 + 1] = (tangent.x / flat) * cos;
    target[(PATH_SAMPLES + i) * 4 + 2] = Math.sin(turn) * spread * 0.8;
  }
}
