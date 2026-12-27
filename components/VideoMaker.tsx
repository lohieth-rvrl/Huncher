'use client';
import { useEffect, useRef, useState } from 'react';
import Section from './Section';
import { reason, useNotify } from './Dialog';
import Choice from './Choice';
import { prepareAudio } from '@/lib/audio';
import { DEFAULT_LAYOUT, drawFrame, STYLES, type Box, type Item, type Layout, type Scene, type Style } from '@/lib/draw';
import { loadGif, loadImage, loadVisual, type Gif, type Visual } from '@/lib/media';
import { recordVideo } from '@/lib/record';
import { saveVideo } from '@/lib/storage';
import type { Channel } from '@/lib/youtube';

const LIBRARY = ['notes', 'equalizer', 'vinyl', 'heart', 'bell'];
const ITEMS: [Item, string][] = [['visual', 'Animation'], ['title', 'Title'], ['subtitle', 'Description'], ['gif', 'GIF']];
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const cap = (v: string) => v[0].toUpperCase() + v.slice(1);

type Props = {
  title: string;
  onTitle: (value: string) => void;
  channels: Channel[];
  onSaved: (id: number) => void;
  children: React.ReactNode;
};

export default function VideoMaker({ title, onTitle, channels, onSaved, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const abort = useRef<AbortController | null>(null);
  const boxes = useRef<Partial<Record<Item, Box>>>({});
  const drag = useRef<{ item: Item; dx: number; dy: number } | null>(null);
  const [subtitle, setSubtitle] = useState('Ringtone');
  const [shape, setShape] = useState('1920x1080');
  const [style, setStyle] = useState<Style>('ring');
  const [color, setColor] = useState('#e30613');
  const [sharpness, setSharpness] = useState(30);
  const [bgFile, setBgFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [picture, setPicture] = useState('');
  const [gifFile, setGifFile] = useState<File | null>(null);
  const [library, setLibrary] = useState('');
  const [keep, setKeep] = useState('24');
  const [background, setBackground] = useState<Visual | null>(null);
  const [logo, setLogo] = useState<Visual | null>(null);
  const [gif, setGif] = useState<Gif | null>(null);
  const [layout, setLayout] = useState<Layout>(DEFAULT_LAYOUT);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const notify = useNotify();
  const fail = (title: string, text?: string) => notify({ kind: 'error', title, message: text });
  const [width, height] = shape.split('x').map(Number);

  // The scene is read through a ref so that dragging is smooth, also while the preview animates.
  const scene: Scene = { layout, background, logo, gif, title: title || 'Your title', subtitle, style, color };
  const latest = useRef(scene);
  latest.current = scene;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('layout') || 'null');
      if (saved) setLayout({ ...DEFAULT_LAYOUT, ...saved });
    } catch { /* keep the default positions */ }
  }, []);

  function change(item: Item, patch: Partial<Layout[Item]>) {
    setLayout((old) => {
      const next = { ...old, [item]: { ...old[item], ...patch } };
      localStorage.setItem('layout', JSON.stringify(next));
      return next;
    });
  }

  // Load chosen files as soon as they are picked, so the preview shows them.
  useEffect(() => {
    let live = true;
    let video: HTMLVideoElement | null = null;
    if (!bgFile) return setBackground(null);
    loadVisual(bgFile, sharpness / 100)
      .then((visual) => {
        if (visual instanceof HTMLVideoElement) video = visual;
        if (live) setBackground(visual);
        else video?.pause();
      })
      .catch(() => live && fail('That image or video could not be opened'));
    return () => { live = false; video?.pause(); };
  }, [bgFile, sharpness]);

  useEffect(() => {
    let live = true;
    const load = logoFile
      ? loadVisual(logoFile, sharpness / 100)
      : picture
        ? fetch(picture).then((r) => r.blob()).then((b) => loadImage(URL.createObjectURL(b)))
        : Promise.resolve(null);
    load.then((visual) => live && setLogo(visual)).catch(() => live && setLogo(null));
    return () => { live = false; };
  }, [logoFile, picture, sharpness]);

  useEffect(() => {
    let live = true;
    const load = async () => {
      const data = gifFile ? await gifFile.arrayBuffer() : library ? await (await fetch(`/gifs/${library}.gif`)).arrayBuffer() : null;
      const next = data ? await loadGif(data) : null;
      if (!live) return;
      setGif(next);
      if (data && !next) fail('This browser cannot animate GIFs', 'Use Chrome on a computer.');
    };
    load().catch(() => live && fail('That GIF could not be opened'));
    return () => { live = false; };
  }, [gifFile, library]);

  // Animated preview with stand-in sound levels.
  useEffect(() => {
    const g = canvas.current?.getContext('2d');
    if (!g || busy) return;
    const levels = new Uint8Array(256);
    let frame = 0;
    const paint = (ms: number) => {
      const t = ms / 1000;
      for (let i = 0; i < levels.length; i++) levels[i] = 90 + 80 * Math.sin(i / 3 + t * 2);
      boxes.current = drawFrame(g, latest.current, levels, t);
      frame = requestAnimationFrame(paint);
    };
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, [busy, shape]);

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
  };

  function grab(event: React.PointerEvent<HTMLCanvasElement>) {
    if (busy) return;
    const p = point(event);
    const x = p.x * width, y = p.y * height, pad = 20;
    const item = (['gif', 'subtitle', 'title', 'visual'] as Item[]).find((name) => {
      const b = boxes.current[name];
      return b && x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
    });
    if (!item) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { item, dx: layout[item].x - p.x, dy: layout[item].y - p.y };
  }

  function move(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drag.current) return;
    const p = point(event);
    change(drag.current.item, { x: clamp(p.x + drag.current.dx), y: clamp(p.y + drag.current.dy) });
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const audioFile = form.get('audio');
    if (!(audioFile instanceof File) || audioFile.size === 0) return fail('Choose an audio file first');
    setBusy(true);
    setProgress(0);
    setMessage('Preparing audio…');
    abort.current = new AbortController();
    try {
      const audio = await prepareAudio(audioFile, {
        start: Number(form.get('start')),
        length: Number(form.get('length')),
        enhance: form.has('enhance'),
        fade: form.has('fade'),
      });
      if (background instanceof HTMLVideoElement) background.currentTime = 0;
      setMessage('Recording. Keep this tab open and visible.');
      const { blob, extension } = await recordVideo(
        canvas.current!, audio,
        { ...latest.current, title },
        (seconds) => setProgress(seconds / audio.duration),
        abort.current.signal,
      );
      const name = (title.trim() || 'video').replace(/[\\/:*?"<>|]+/g, ' ');
      const hours = Number(keep);
      const id = Date.now();
      await saveVideo({ id, name: `${name}.${extension}`, blob, expires: id + hours * 3_600_000 });
      onSaved(id);
      setMessage('');
      notify({ kind: 'success', title: 'Video created', message: `${name} is under Saved videos.`, action: { label: 'Upload to a channel →', href: `/post?video=${id}` } });
    } catch (error) {
      setMessage('');
      fail('Could not create the video', reason(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Section title="Audio and image" step={1}>
        <form id="maker" onSubmit={create}>
          <label>Audio<input type="file" name="audio" accept="audio/*" /></label>
          <label>Image (choose again to change it)<input type="file" accept="image/*,video/*" onChange={(e) => setBgFile(e.target.files?.[0] ?? null)} /></label>
          <label>Title on the video<input value={title} maxLength={80} onChange={(e) => onTitle(e.target.value)} /></label>
          <label>Description on the video<textarea rows={2} maxLength={200} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} /></label>
          <Choice label="Shape" name="shape" value={shape} onChange={setShape}
            options={[{ value: '1920x1080', label: 'Horizontal 16:9' }, { value: '1080x1920', label: 'Vertical 9:16' }]} />
          <Choice label="Animation" name="animation" value={style} onChange={(v) => setStyle(v as Style)}
            options={STYLES.map((v) => ({ value: v, label: cap(v) }))} />
          <Choice label="GIF" name="library" value={library} onChange={setLibrary}
            options={[{ value: '', label: 'None' }, ...LIBRARY.map((v) => ({ value: v, label: cap(v), image: `/gifs/${v}.gif` }))]} />
          <label>Or your own GIF<input type="file" accept="image/gif" onChange={(e) => setGifFile(e.target.files?.[0] ?? null)} /></label>
          <details>
            <summary>More options</summary>
            <label>Logo<input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} /></label>
            <div className="row">
              <Choice label="Or use a channel picture" name="picture" value={picture} onChange={setPicture}
                options={[{ value: '', label: 'None' }, ...channels.map((c) => ({ value: c.picture, label: c.name, image: c.picture }))]} />
              <label>Animation colour<input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
              <Choice label="Keep video for" name="keep" value={keep} onChange={setKeep}
                options={[{ value: '1', label: '1 hour' }, { value: '24', label: '1 day' }, { value: '168', label: '7 days' }]} />
              <label>Image sharpening<input type="range" min={0} max={100} value={sharpness} onChange={(e) => setSharpness(Number(e.target.value))} /></label>
              <label>Start (seconds)<input type="number" name="start" defaultValue={0} min={0} step="0.1" /></label>
              <label>Length (0 = full)<input type="number" name="length" defaultValue={0} min={0} step="0.1" /></label>
            </div>
            <label className="check"><input type="checkbox" name="enhance" defaultChecked />Enhance audio</label>
            <label className="check"><input type="checkbox" name="fade" defaultChecked />Fade in and out</label>
          </details>
        </form>
      </Section>
      <Section title="Arrange and create" step={2}>
        <p className="hint">Drag the animation, title, description or GIF to move it. Use the sliders to change its size.</p>
        <div className="screen">
          <canvas ref={canvas} width={width} height={height} aria-label="Video preview"
            onPointerDown={grab} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
        </div>
        <div className="sizes">
          {ITEMS.map(([item, label]) => (
            <label key={item}>{label} size
              <input type="range" min={0.4} max={3} step={0.05} value={layout[item].size} disabled={busy || (item === 'gif' && !gif)}
                onChange={(e) => change(item, { size: Number(e.target.value) })} />
            </label>
          ))}
        </div>
        <button type="button" className="small" disabled={busy} onClick={() => { setLayout(DEFAULT_LAYOUT); localStorage.removeItem('layout'); }}>Reset positions</button>
        <div>
          <button className="primary" form="maker" disabled={busy}>{busy ? 'Recording…' : 'Create video →'}</button>
          {busy && <button type="button" onClick={() => abort.current?.abort()}>Cancel</button>}
        </div>
        {busy && <progress value={progress} />}
        <p role="status">{message}</p>
        {children}
      </Section>
    </>
  );
}
