'use client';
import { useEffect, useRef, useState } from 'react';
import { prepareAudio } from '@/lib/audio';
import { drawFrame, STYLES, type Style } from '@/lib/draw';
import { loadGif, loadImage, loadVisual, type Visual } from '@/lib/media';
import { recordVideo } from '@/lib/record';
import { saveVideo } from '@/lib/storage';
import Section from './Section';
import type { Channel } from '@/lib/youtube';

const LIBRARY = ['notes', 'equalizer', 'vinyl', 'heart', 'bell'];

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
  const [subtitle, setSubtitle] = useState('Ringtone');
  const [shape, setShape] = useState('1920x1080');
  const [style, setStyle] = useState<Style>('ring');
  const [color, setColor] = useState('#e30613');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [width, height] = shape.split('x').map(Number);

  useEffect(() => {
    const g = canvas.current?.getContext('2d');
    if (!g || busy) return;
    const levels = new Uint8Array(256).map((_, i) => 90 + 80 * Math.sin(i / 3));
    drawFrame(g, { background: null, logo: null, gif: null, title: title || 'Your title', subtitle, style, color }, levels, 1);
  }, [title, subtitle, style, color, shape, busy]);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = (name: string) => {
      const value = form.get(name);
      return value instanceof File && value.size > 0 ? value : null;
    };
    const audioFile = file('audio');
    if (!audioFile) return setMessage('Choose an audio file first.');
    setBusy(true);
    setProgress(0);
    setMessage('Preparing audio and images…');
    abort.current = new AbortController();
    let background: Visual | null = null;
    try {
      const audio = await prepareAudio(audioFile, {
        start: Number(form.get('start')),
        length: Number(form.get('length')),
        enhance: form.has('enhance'),
        fade: form.has('fade'),
      });
      const sharpness = Number(form.get('sharpness')) / 100;
      const bgFile = file('background');
      background = bgFile ? await loadVisual(bgFile, sharpness) : null;
      const logoFile = file('logo');
      let logo: Visual | null = logoFile ? await loadVisual(logoFile, sharpness) : null;
      const picture = String(form.get('channelLogo') ?? '');
      if (!logo && picture) {
        logo = await fetch(picture)
          .then((r) => r.blob())
          .then((b) => loadImage(URL.createObjectURL(b)))
          .catch(() => null);
      }
      const own = file('gif');
      const choice = String(form.get('library'));
      const gifData = own ? await own.arrayBuffer() : choice ? await (await fetch(`/gifs/${choice}.gif`)).arrayBuffer() : null;
      const gif = gifData ? await loadGif(gifData) : null;

      setMessage('Recording. Keep this tab open and visible.');
      const { blob, extension } = await recordVideo(
        canvas.current!, audio,
        { background, logo, gif, title, subtitle, style, color },
        (seconds) => setProgress(seconds / audio.duration),
        abort.current.signal,
      );
      const name = (title.trim() || 'video').replace(/[\\/:*?"<>|]+/g, ' ');
      const hours = Number(form.get('keep'));
      const id = Date.now();
      await saveVideo({ id, name: `${name}.${extension}`, blob, expires: Date.now() + hours * 3_600_000 });
      onSaved(id);
      setMessage('Done. Your video is under Saved videos.');
    } catch (error) {
      setMessage(`Could not create the video: ${error instanceof Error ? error.message : 'unknown error'}`);
    } finally {
      if (background instanceof HTMLVideoElement) background.pause();
      setBusy(false);
    }
  }

  return (
    <>
      <Section title="Audio and image" step={1}>
        <form onSubmit={create}>
          <label>Audio<input type="file" name="audio" accept="audio/*" /></label>
          <label>Image (choose again to change it)<input type="file" name="background" accept="image/*,video/*" /></label>
          <label>Song name<input value={title} maxLength={80} onChange={(e) => onTitle(e.target.value)} /></label>
          <label>Second line on the video<input value={subtitle} maxLength={80} onChange={(e) => setSubtitle(e.target.value)} /></label>
          <div className="row">
            <label>Shape
              <select value={shape} onChange={(e) => setShape(e.target.value)}>
                <option value="1920x1080">Horizontal 16:9</option>
                <option value="1080x1920">Vertical 9:16</option>
              </select>
            </label>
            <label>Animation
              <select value={style} onChange={(e) => setStyle(e.target.value as Style)}>
                {STYLES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
          </div>
          <details>
            <summary>More options</summary>
            <label>Logo<input type="file" name="logo" accept="image/*" /></label>
            <label>Or use a channel picture
              <select name="channelLogo" defaultValue="">
                <option value="">None</option>
                {channels.map((c) => <option key={c.id} value={c.picture}>{c.name}</option>)}
              </select>
            </label>
            <div className="row">
              <label>Built-in GIF
                <select name="library" defaultValue="">
                  <option value="">None</option>
                  {LIBRARY.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <label>Or your GIF<input type="file" name="gif" accept="image/gif" /></label>
              <label>Animation colour<input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
              <label>Keep video for
                <select name="keep" defaultValue="24">
                  <option value="1">1 hour</option><option value="24">1 day</option><option value="168">7 days</option>
                </select>
              </label>
              <label>Start (seconds)<input type="number" name="start" defaultValue={0} min={0} step="0.1" /></label>
              <label>Length (0 = full)<input type="number" name="length" defaultValue={0} min={0} step="0.1" /></label>
            </div>
            <label>Image sharpening<input type="range" name="sharpness" min={0} max={100} defaultValue={30} /></label>
            <label className="check"><input type="checkbox" name="enhance" defaultChecked />Enhance audio</label>
            <label className="check"><input type="checkbox" name="fade" defaultChecked />Fade in and out</label>
          </details>
          <button className="primary" disabled={busy}>{busy ? 'Recording…' : 'Create video →'}</button>
          {busy && <button type="button" onClick={() => abort.current?.abort()}>Cancel</button>}
          {busy && <progress value={progress} />}
          <p role="status">{message}</p>
        </form>
      </Section>
      <Section title="Preview" step={2}>
        <div className="screen"><canvas ref={canvas} width={width} height={height} aria-label="Video preview" /></div>
        {children}
      </Section>
    </>
  );
}
