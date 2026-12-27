import type { Gif, Visual } from './media';

export const STYLES = ['ring', 'bars', 'wave', 'mirror', 'particles'] as const;
export type Style = (typeof STYLES)[number];

export type Scene = {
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
  const W = g.canvas.width, H = g.canvas.height;
  const R = Math.min(W, H) * 0.17, cx = W / 2, cy = H * 0.42;
  const level = (i: number) => (levels[i] ?? 0) / 255;
  const bass = (level(1) + level(2) + level(3) + level(4)) / 4;

  g.fillStyle = '#14080c';
  g.fillRect(0, 0, W, H);
  if (scene.background) cover(g, scene.background, W, H);
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.fillRect(0, 0, W, H);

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
      g.arc(x, y, 3 + v * 14, 0, 7);
      g.fill();
    }
  }

  if (scene.logo) {
    const r = R * (1 + bass * 0.06);
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, 7);
    g.clip();
    g.translate(cx - r, cy - r);
    cover(g, scene.logo, 2 * r, 2 * r);
    g.restore();
  }
  if (scene.gif) {
    const at = t % scene.gif.total;
    const frame = scene.gif.frames.find((f) => f.end > at) ?? scene.gif.frames[0];
    const s = R * 1.2;
    g.drawImage(frame.image, W - s - 40, 40, s, (s * frame.image.displayHeight) / frame.image.displayWidth);
  }

  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.shadowColor = 'rgba(0,0,0,.7)';
  g.shadowBlur = 12;
  g.font = `800 ${W * 0.055}px system-ui`;
  g.fillText(scene.title, cx, H * 0.82, W * 0.9);
  g.font = `500 ${W * 0.035}px system-ui`;
  g.fillText(scene.subtitle, cx, H * 0.82 + W * 0.055, W * 0.9);
  g.shadowBlur = 0;
}
