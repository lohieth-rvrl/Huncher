'use client';
import { useCallback, useEffect, useState } from 'react';
import Script from 'next/script';
import { listChannels, removeChannel, saveChannel } from '@/lib/channels';
import { GOOGLE_CLIENT_ID } from '@/lib/env';
import type { SavedVideo } from '@/lib/storage';
import { LANGUAGES, templateDraft, type Language } from '@/lib/templates';
import { getToken, myChannel, upload, type Channel, type Metadata } from '@/lib/youtube';

type Props = { signedIn: boolean; videos: SavedVideo[]; songName: string; onPicture: (url: string) => void };

export default function YouTubePanel({ signedIn, videos, songName, onPicture }: Props) {
  const [clientId, setClientId] = useState(GOOGLE_CLIENT_ID);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [channelId, setChannelId] = useState('');
  const [videoId, setVideoId] = useState(0);
  const [language, setLanguage] = useState<Language>('English');
  const [meta, setMeta] = useState<Metadata>({ title: '', description: '', tags: '', visibility: 'private' });
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const channel = channels.find((c) => c.id === channelId);
  const video = videos.find((v) => v.id === videoId) ?? videos[0];
  const set = (patch: Partial<Metadata>) => setMeta((m) => ({ ...m, ...patch }));

  const reload = useCallback(async (select?: string) => {
    const list = await listChannels(signedIn);
    setChannels(list);
    setChannelId((current) => select ?? (list.some((c) => c.id === current) ? current : list[0]?.id ?? ''));
  }, [signedIn]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) setClientId(localStorage.getItem('cid') ?? '');
    reload().catch((e) => setMessage(e.message));
  }, [reload]);
  useEffect(() => { onPicture(channel?.picture ?? ''); }, [channel, onPicture]);

  async function task(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong.');
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }

  const connect = () => task(async () => {
    const found = await myChannel(await getToken(clientId));
    await saveChannel(signedIn, found);
    await reload(found.id);
    setMessage(`Connected ${found.name}`);
  });

  const draft = () => task(async () => {
    const name = songName.trim();
    if (!name) return setMessage('Type a title in the video settings first.');
    setMessage('Drafting…');
    const response = await fetch('/api/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, channel: channel?.name ?? '', language }),
    }).catch(() => null);
    if (response?.ok) {
      set(await response.json());
      setMessage('AI draft ready. Check it before posting.');
    } else {
      set(templateDraft(name, channel?.name ?? '', language));
      const reason = response ? (await response.json().catch(() => ({}))).error : 'No connection.';
      setMessage(`Used the standard template. ${reason ?? ''}`);
    }
  });

  const post = () => task(async () => {
    if (!rights) return setMessage('Tick the rights box first.');
    if (!meta.title.trim()) return setMessage('Add a title first.');
    if (!channel) return setMessage('Connect a channel first.');
    if (!video || video.expires <= Date.now()) return setMessage('Create a video first.');
    const token = await getToken(clientId);
    const actual = await myChannel(token);
    if (actual.id !== channel.id) throw new Error(`You picked ${actual.name} in Google, not ${channel.name}.`);
    setMessage(`Uploading ${video.name} to ${channel.name}…`);
    const result = await upload(token, video.blob, meta, setProgress);
    const note = result.visibility !== meta.visibility || (meta.visibility !== 'private')
      ? ' If it shows as private, your Google project still needs YouTube\'s API audit.' : '';
    setMessage(`Uploaded: https://youtu.be/${result.id}.${note}`);
    setRights(false);
  });

  return (
    <div className="card">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      <h2>YouTube</h2>
      {!GOOGLE_CLIENT_ID && (
        <label>Google Client ID
          <input value={clientId} placeholder="xxxx.apps.googleusercontent.com"
            onChange={(e) => { setClientId(e.target.value.trim()); localStorage.setItem('cid', e.target.value.trim()); }} />
        </label>
      )}
      <button onClick={connect} disabled={busy}>Connect a channel</button>
      {channel && (
        <button disabled={busy} onClick={() => task(async () => { await removeChannel(signedIn, channel.id); await reload(); setMessage('Channel removed.'); })}>
          Remove channel
        </button>
      )}
      <div className="row">
        <label>Channel
          <select value={channelId} onChange={(e) => setChannelId(e.target.value)}>
            {channels.length === 0 && <option value="">None connected</option>}
            {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Video to post
          <select value={video?.id ?? ''} onChange={(e) => setVideoId(Number(e.target.value))}>
            {videos.length === 0 && <option value="">None saved</option>}
            {videos.map((v) => <option key={v.id} value={v.id}>{v.name} ({new Date(v.id).toLocaleTimeString()})</option>)}
          </select>
        </label>
      </div>
      <label>Language
        <select value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
          {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
        </select>
      </label>
      <button onClick={draft} disabled={busy}>Draft title and description</button>
      <label>YouTube title<input value={meta.title} maxLength={100} onChange={(e) => set({ title: e.target.value })} /></label>
      <label>Description<textarea rows={7} maxLength={4900} value={meta.description} onChange={(e) => set({ description: e.target.value })} /></label>
      <label>Tags (comma separated)<input value={meta.tags} maxLength={450} onChange={(e) => set({ tags: e.target.value })} /></label>
      <label>Visibility
        <select value={meta.visibility} onChange={(e) => set({ visibility: e.target.value as Metadata['visibility'] })}>
          <option value="private">Private</option><option value="unlisted">Unlisted</option><option value="public">Public</option>
        </select>
      </label>
      <label><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} />I have the rights to this audio and artwork</label>
      <button className="primary" onClick={post} disabled={busy}>Post to YouTube</button>
      {progress > 0 && <progress value={progress} />}
      <p role="status">{message}</p>
      <p className="hint">YouTube keeps uploads private until your Google project passes its API audit.</p>
    </div>
  );
}
