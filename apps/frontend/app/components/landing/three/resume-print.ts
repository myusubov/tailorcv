import { CLOTH_PRINT } from '../landing-content';

const PRINT_WIDTH = 1200;
const PRINT_HEIGHT = 1600;

const LEFT = 205;
const RIGHT = 80;

/** Draws the sample resume as black ink on white; the cloth shader turns it into thread. */
export async function drawResumePrint(fontFamily: string) {
  await Promise.all([
    document.fonts.load(`400 34px ${fontFamily}`),
    document.fonts.load(`700 44px ${fontFamily}`),
  ]).catch(() => undefined);

  const canvas = document.createElement('canvas');
  canvas.width = PRINT_WIDTH;
  canvas.height = PRINT_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, PRINT_WIDTH, PRINT_HEIGHT);
  ctx.textBaseline = 'alphabetic';

  const text = ({
    value,
    x = LEFT,
    y,
    size = 34,
    weight = 450,
    color = '#000',
  }: {
    value: string;
    x?: number;
    y: number;
    size?: number;
    weight?: number;
    color?: string;
  }) => {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
    return x + ctx.measureText(value).width;
  };

  const paragraph = ({
    value,
    x = LEFT,
    y,
  }: {
    value: string;
    x?: number;
    y: number;
  }) => {
    ctx.font = `450 34px ${fontFamily}`;
    const maxWidth = PRINT_WIDTH - RIGHT - x;
    let line = '';
    let top = y;
    value.split(' ').forEach((word) => {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth) {
        text({ value: line, x, y: top, color: '#2a2a2a' });
        line = word;
        top += 46;
      } else {
        line = next;
      }
    });
    text({ value: line, x, y: top, color: '#2a2a2a' });
  };

  const { name, contact, headline, summary, skills, project } = CLOTH_PRINT;

  text({ value: name, y: 160, size: 82, weight: 700 });
  text({ value: contact, y: 212, color: '#3a3a3a' });
  text({ value: headline, y: 306, size: 45, weight: 680 });
  paragraph({ value: summary, y: 362 });

  text({ value: 'Skills', y: 566, size: 42, weight: 700 });
  skills.forEach(({ group, items }, index) => {
    const y = 624 + index * 48;
    const x = text({ value: `${group}: `, y, weight: 680 });
    text({ value: items, x: x + 8, y, color: '#2a2a2a' });
  });

  text({ value: 'Projects', y: 926, size: 42, weight: 700 });
  const nameEnd = text({ value: project.name, y: 984, weight: 680 });
  text({ value: project.tech, x: nameEnd + 18, y: 984, color: '#3a3a3a' });
  project.bullets.forEach((bullet, index) => {
    const y = 1044 + index * 144;
    ctx.beginPath();
    ctx.arc(LEFT + 8, y - 12, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#000';
    ctx.fill();
    paragraph({ value: bullet, x: LEFT + 34, y });
  });

  return canvas;
}
