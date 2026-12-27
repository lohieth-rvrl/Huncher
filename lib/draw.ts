import type { Gif, Visual } from './media';

export const STYLES = ['ring', 'bars', 'wave', 'mirror', 'particles'] as const;
export type Style = (typeof STYLES)[number];

/** x and y are the centre of an item as fractions of the frame; size is a multiplier. */
export type Place = { x: number; y: number; size: number };
export type Item = 'title' | 'subtitle' | 'gif' | 'visual';
export type Layout = Record<Item, Place>;
export type Box = { x: number; y: number; w: number; h: number };
export const DEFAULT_LAYOUT: Layout = {
  title: { x: 0.5, y: 0.8, size: 1 },
  subtitle: { x: 0.5, y: 0.89, size: 1 },
  gif: { x: 0.86, y: 0.2, size: 1 },
  visual: { x: 0.5, y: 0.42, size: 1 }, // the animation and logo
};

export type Scene = {
  layout: Layout;
  background: Visual | null;
  logo: Visual | null;
  gif: Gif | null;
  title: string;
  subtitle: string;
  style: Style;
  color: string;
};

function cover(g: CanvasRenderingContext2D, m: Visual, w: number, h: number) {
  const mw = m instanceof HTMLVideoElement ? m.videoWidth : m instanceof HTMLImageElement ? m.naturalWidth : m.width;
  const mh = m instanceof HTMLVideoElement ? m.videoHeight : m instanceof HTMLImageElement ? m.naturalHeight : m.height;
  const s = Math.max(w / mw, h / mh);
  g.drawImage(m, (w - mw * s) / 2, (h - mh * s) / 2, mw * s, mh * s);
}

/** Draws one frame. `levels` are frequency values 0-255, `t` is seconds into the clip. */
export function drawFrame(g: CanvasRenderingContext2D, scene: Scene, levels: Uint8Array, t: number) {
  const boxes: Partial<Record<Item, Box>> = {};
  const W = g.canvas.width, H = g.canvas.height;
  const R = Math.min(W, H) * 0.17, cx = W / 2, cy = H * 0.42;
  const level = (i: number) => (levels[i] ?? 0) / 255;
  const bass = (level(1) + level(2) + level(3) + level(4)) / 4;

  g.fillStyle = '#14080c';
  g.fillRect(0, 0, W, H);
  if (scene.background) cover(g, scene.background, W, H);
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.fillRect(0, 0, W, H);

  // The animation and logo move and grow together, each around its own centre.
  const v = scene.layout.visual;
  const dx = (v.x - 0.5) * W, dy = (v.y - 0.42) * H;
  const anchorY = scene.style === 'ring' ? cy : scene.style === 'bars' ? H * 0.72 : H * 0.68;
  const around = (y: number) => {
    g.translate(cx + dx, y + dy);
    g.scale(v.size, v.size);
    g.translate(-cx, -y);
  };
  if (scene.style !== 'particles') {
    const w = scene.style === 'ring' ? R * 3.5 : W * 0.86;
    const h = scene.style === 'ring' ? R * 3.5 : H * 0.2;
    boxes.visual = { x: cx + dx - (w * v.size) / 2, y: anchorY + dy - (h * v.size) / 2, w: w * v.size, h: h * v.size };
  }
  g.save();
  if (scene.style !== 'particles') around(anchorY);

  g.strokeStyle = g.fillStyle = scene.color;
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  if (scene.style === 'ring') {
    for (let i = 0; i < 90; i++) {
      for (const side of [1, -1]) {
        const a = -Math.PI / 2 + (side * (i + 0.5) * Math.PI) / 90;
        const r = R * 1.12, e = r + 4 + level(i * 2) * R * 0.6;
        g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        g.lineTo(cx + Math.cos(a) * e, cy + Math.sin(a) * e);
      }
    }
  } else if (scene.style === 'bars' || scene.style === 'mirror') {
    const mirror = scene.style === 'mirror';
    const y = H * (mirror ? 0.68 : 0.72);
    for (let i = 0; i < 64; i++) {
      const x = W * 0.08 + (i * W * 0.84) / 63, v = 4 + level(i * 2) * H * (mirror ? 0.08 : 0.16);
      g.moveTo(x, mirror ? y + v : y);
      g.lineTo(x, y - v);
    }
  } else if (scene.style === 'wave') {
    for (let i = 0; i < 90; i++) {
      const x = W * 0.05 + i * W * 0.01, y = H * 0.68 - level(i * 2) * H * 0.12 * (i % 2 ? 1 : -1);
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
  }
  g.stroke();
  if (scene.style === 'particles') {
    for (let i = 0; i < 80; i++) {
      const v = level((i % 40) * 3);
      const x = (((i * 0.618) % 1) * W + Math.sin(t + i) * 20);
      const y = H - ((((i * 0.377) % 1) * H + t * (30 + (i % 7) * 12)) % H);
      g.beginPath();
      g.arc(x, y, (3 + v * 14) * scene.layout.visual.size, 0, 7);
      g.fill();
    }
  }

  g.restore();

  if (scene.logo) {
    const r = R * (1 + bass * 0.06);
    g.save();
    around(cy);
    g.beginPath();
    g.arc(cx, cy, r, 0, 7);
    g.clip();
    g.translate(cx - r, cy - r);
    cover(g, scene.logo, 2 * r, 2 * r);
    g.restore();
  }
  if (scene.logo) boxes.visual ??= { x: cx + dx - R * v.size, y: cy + dy - R * v.size, w: 2 * R * v.size, h: 2 * R * v.size };
  if (scene.gif) {
    const at = t % scene.gif.total;
    const frame = scene.gif.frames.find((f) => f.end > at) ?? scene.gif.frames[0];
    const place = scene.layout.gif;
    const w = R * 1.2 * place.size;
    const h = (w * frame.image.displayHeight) / frame.image.displayWidth;
    boxes.gif = { x: place.x * W - w / 2, y: place.y * H - h / 2, w, h };
    g.drawImage(frame.image, boxes.gif.x, boxes.gif.y, w, h);
  }

  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,.7)';
  g.shadowBlur = 12;
  const short = Math.min(W, H);
  const text = (item: 'title' | 'subtitle', value: string, weight: number, base: number) => {
    if (!value.trim()) return;
    const place = scene.layout[item];
    const px = base * short * place.size;
    g.font = `${weight} ${px}px system-ui`;
    const lines = wrap(g, value, W * 0.9);
    const w = Math.max(...lines.map((line) => g.measureText(line).width));
    const h = lines.length * px * 1.2;
    lines.forEach((line, i) => g.fillText(line, place.x * W, place.y * H - h / 2 + px * 0.6 + i * px * 1.2, W * 0.95));
    boxes[item] = { x: place.x * W - w / 2, y: place.y * H - h / 2, w, h };
  };
  text('title', scene.title, 800, 0.09);
  text('subtitle', scene.subtitle, 500, 0.055);
  g.shadowBlur = 0;
  return boxes;
}

/** Splits text into lines that fit, keeping the writer's own line breaks. */
function wrap(g: CanvasRenderingContext2D, value: string, max: number): string[] {
  const lines: string[] = [];
  for (const paragraph of value.split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && g.measureText(next).width > max) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines.slice(0, 6);
}
