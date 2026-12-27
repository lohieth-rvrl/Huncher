'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Choice from './Choice';
import Section from './Section';
import { reason, useNotify } from './Dialog';
import { useSession } from './Session';
import type { SavedVideo } from '@/lib/storage';
import { buildDraft, LANGUAGES, type Draft, type Language, type Song } from '@/lib/templates';
import { channelToken, upload, type Metadata } from '@/lib/youtube';

const songName = (video?: SavedVideo) => video?.name.replace(/\.(mp4|webm)$/, '') ?? '';
const EMPTY = { emoji: '🎵', composer: '', singers: '', lyrics: '' };

export default function PostPanel({ videos }: { videos: SavedVideo[] }) {
  const { clientId, channels } = useSession();
  const [videoId, setVideoId] = useState(Number(useSearchParams().get('video')));
  const [channelId, setChannelId] = useState('');
  const [name, setName] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>('Telugu');
  const [credits, setCredits] = useState(EMPTY);
  const [brand, setBrand] = useState('Hunchy POP');
  const [email, setEmail] = useState('');
  const [edits, setEdits] = useState<Partial<Draft>>({});
  const [visibility, setVisibility] = useState<Metadata['visibility']>('private');
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState(''); // progress only; results open a dialog
  const [source, setSource] = useState('');
  const notify = useNotify();
  const fail = (title: string, text?: string) => notify({ kind: 'error', title, message: text });
  const video = videos.find((v) => v.id === videoId) ?? videos[0];
  const channel = channels.find((c) => c.id === channelId);

  const song: Song = { name: name ?? songName(video), language, brand, email, ...credits };
  const meta: Metadata = { ...buildDraft(song), ...edits, visibility };

  useEffect(() => {
    setBrand(localStorage.getItem('brand') ?? 'Hunchy POP');
    setEmail(localStorage.getItem('contact') ?? '');
  }, []);

  // A changed song detail rebuilds the text, so hand edits are dropped.
  const credit = (patch: Partial<typeof EMPTY>) => { setCredits((c) => ({ ...c, ...patch })); setEdits({}); };

  function pickVideo(id: number) {
    setVideoId(id);
    setName(null);
    setCredits(EMPTY);
    setEdits({});
    setRights(false);
    setSource('');
  }

  async function task(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } catch (error) {
      setMessage('');
      fail('Something went wrong', reason(error));
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }

  const suggest = () => task(async () => {
    if (!song.name.trim()) return fail('Type the song name first');
    setMessage('Searching the web…');
    setSource('');
    const response = await fetch('/api/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: song.name, language }),
    });
    const data = await response.json().catch(() => ({}));
    setMessage('');
    if (!response.ok) return fail('Could not fill the details', data.error ?? 'AI is not available. Type the details yourself.');
    if (!data.composer && !data.singers && !data.lyrics) return fail('No credits found', 'The web pages did not list them. Type the details yourself.');
    credit({
      emoji: data.emoji || credits.emoji,
      composer: data.composer || credits.composer,
      singers: data.singers || credits.singers,
      lyrics: data.lyrics || credits.lyrics,
    });
    setSource(data.source ?? '');
    notify({ kind: 'success', title: 'Details filled in', message: 'They come from Wikipedia and were picked out by AI. Check every name.' });
  });

  const post = () => task(async () => {
    if (!channel) return fail('Choose a channel first');
    if (!video || video.expires <= Date.now()) return fail('Create a video first');
    if (!song.name.trim() || !meta.title.trim()) return fail('Type the song name first');
    if (!rights) return fail('Tick the rights box first');
    const token = await channelToken(clientId, channel);
    setMessage(`Uploading ${video.name} to ${channel.name}…`);
    const result = await upload(token, video.blob, meta, setProgress);
    setMessage('');
    const held = visibility === 'public' && result.visibility !== 'public';
    notify({
      kind: 'success',
      title: 'Uploaded',
      message: `${meta.title} is on ${channel.name}.${held ? ' YouTube set it to private.' : ''}`,
      action: { label: 'Open in YouTube Studio', href: `https://studio.youtube.com/video/${result.id}/edit` },
    });
    setRights(false);
  });

  return (
    <>
      <Section title="Channel and video" step={1}>
        <Choice label="Which channel?" name="channel" value={channelId} onChange={setChannelId}
          options={channels.map((c) => ({ value: c.id, label: c.name, note: c.account, image: c.picture }))} />
        {channels.length === 0 && <p><Link href="/connect">Connect a channel first →</Link></p>}
        <Choice label="Which video?" name="video" value={String(video?.id ?? '')} onChange={(v) => pickVideo(Number(v))}
          options={videos.map((v) => ({ value: String(v.id), label: v.name, note: new Date(v.id).toLocaleTimeString() }))} />
        {videos.length === 0 && <p><Link href="/plugins/audio-to-video">Create a video first →</Link></p>}
      </Section>

      <Section title="Song details" step={2}>
        <label>Song name<input value={song.name} maxLength={80} onChange={(e) => { setName(e.target.value); setEdits({}); }} /></label>
        <Choice label="Song language" name="language" value={language} onChange={(v) => { setLanguage(v as Language); setEdits({}); }}
          options={LANGUAGES.map((l) => ({ value: l, label: l }))} />
        <button onClick={suggest} disabled={busy}>✦ Search the web and fill details</button>
        <p role="status">{message}</p>
        {source && <p className="hint">Source: <a href={source} target="_blank" rel="noreferrer">{decodeURIComponent(source.split('/wiki/')[1] ?? source).replace(/_/g, ' ')} (Wikipedia)</a></p>}
        <div className="pair">
          <label>Music<input value={credits.composer} maxLength={80} onChange={(e) => credit({ composer: e.target.value })} /></label>
          <label>Singers<input value={credits.singers} maxLength={120} onChange={(e) => credit({ singers: e.target.value })} /></label>
          <label>Lyrics<input value={credits.lyrics} maxLength={80} onChange={(e) => credit({ lyrics: e.target.value })} /></label>
          <label>Emoji<input value={credits.emoji} maxLength={8} onChange={(e) => credit({ emoji: e.target.value })} /></label>
          <label>Your brand<input value={brand} maxLength={40} onChange={(e) => { setBrand(e.target.value); setEdits({}); localStorage.setItem('brand', e.target.value); }} /></label>
          <label>Contact email (shown publicly)<input type="email" value={email} maxLength={80} onChange={(e) => { setEmail(e.target.value); setEdits({}); localStorage.setItem('contact', e.target.value); }} /></label>
        </div>
      </Section>

      <Section title="Check and post" step={3}>
        <p className="target">Posting to: <strong>{channel ? `${channel.name} (${channel.account})` : 'no channel chosen'}</strong></p>
        <label>YouTube title<input value={meta.title} maxLength={100} onChange={(e) => setEdits((x) => ({ ...x, title: e.target.value }))} /></label>
        <label>Description<textarea rows={16} maxLength={4900} value={meta.description} onChange={(e) => setEdits((x) => ({ ...x, description: e.target.value }))} /></label>
        <label>Tags (comma separated)<input value={meta.tags} maxLength={450} onChange={(e) => setEdits((x) => ({ ...x, tags: e.target.value }))} /></label>
        <Choice label="Who can see it" name="visibility" value={visibility} onChange={(v) => setVisibility(v as Metadata['visibility'])}
          options={[{ value: 'private', label: 'Private' }, { value: 'public', label: 'Public' }]} />
        <label className="check"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} />I have the rights to this audio and artwork</label>
        <p className="hint">This confirms you have permission to use them. It does not protect you from copyright claims.</p>
        <button className="primary" onClick={post} disabled={busy}>Post to YouTube →</button>
        {progress > 0 && <progress value={progress} />}
        <p role="status">{message}</p>
        <p className="hint">Public uploads stay private until YouTube has <a href="https://support.google.com/youtube/contact/yt_api_form" target="_blank" rel="noreferrer">audited your Google project</a>.</p>
      </Section>
    </>
  );
}
