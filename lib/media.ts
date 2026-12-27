export type Visual = HTMLCanvasElement | HTMLImageElement | HTMLVideoElement;
export type Gif = { frames: { image: VideoFrame; end: number }[]; total: number };

/** Unsharp mask on a still image (amount 0 to 1). */
function sharpen(image: HTMLImageElement, amount: number): HTMLCanvasElement {
  const scale = Math.min(1, 2560 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  const w = (canvas.width = Math.round(image.naturalWidth * scale));
  const h = (canvas.height = Math.round(image.naturalHeight * scale));
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, 0, 0, w, h);
  if (amount <= 0) return canvas;
  const pixels = g.getImageData(0, 0, w, h);
  const src = pixels.data.slice();
  const out = pixels.data;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const p = i + c;
        const blur = (src[p - 4] + src[p + 4] + src[p - w * 4] + src[p + w * 4]) / 4;
        out[p] = src[p] + (src[p] - blur) * amount * 1.6;
      }
    }
  }
  g.putImageData(pixels, 0, 0);
  return canvas;
}

export async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export async function loadVisual(file: File, amount: number): Promise<Visual> {
  const url = URL.createObjectURL(file);
  if (file.type.startsWith('video')) {
    const video = document.createElement('video');
    video.src = url;
    video.muted = video.loop = video.playsInline = true;
    await video.play();
    return video;
  }
  try {
    return sharpen(await loadImage(url), amount);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function loadGif(data: ArrayBuffer): Promise<Gif | null> {
  if (!('ImageDecoder' in window)) return null;
  const decoder = new ImageDecoder({ data, type: 'image/gif' });
  await decoder.tracks.ready;
  await decoder.completed;
  const frames: Gif['frames'] = [];
  let total = 0;
  const count = decoder.tracks.selectedTrack?.frameCount ?? 0;
  for (let i = 0; i < count; i++) {
    const { image } = await decoder.decode({ frameIndex: i });
    total += (image.duration || 100_000) / 1e6;
    frames.push({ image, end: total });
  }
  decoder.close();
  return frames.length ? { frames, total } : null;
}
