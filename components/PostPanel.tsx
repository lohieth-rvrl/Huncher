'use client';
import { useState } from 'react';
import Window from './Window';
import type { SavedVideo } from '@/lib/storage';
import { LANGUAGES, templateDraft, type Language } from '@/lib/templates';
import { myChannel, upload, youtubeToken, type Channel, type Metadata } from '@/lib/youtube';

type Props = { clientId: string; channel: Channel | null; videos: SavedVideo[]; songName: string };

export default function PostPanel({ clientId, channel, videos, songName }: Props) {
  const [videoId, setVideoId] = useState(0);
  const [notes, setNotes] = useState('');
  const [language, setLanguage] = useState<Language>('English');
  const [meta, setMeta] = useState<Metadata>({ title: '', description: '', tags: '', visibility: 'private' });
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const video = videos.find((v) => v.id === videoId) ?? videos[0];
  const set = (patch: Partial<Metadata>) => setMeta((m) => ({ ...m, ...patch }));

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

  const write = () => task(async () => {
    const name = songName.trim();
    if (!name) return setMessage('Type the song name in step 2 first.');
    setMessage('Writing…');
    const response = await fetch('/api/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, notes, channel: channel?.name ?? '', language }),
    }).catch(() => null);
    if (response?.ok) {
      set(await response.json());
      setMessage('AI description ready. Check it and edit anything.');
    } else {
      set(templateDraft(name, channel?.name ?? '', language, notes.trim()));
      const reason = response ? (await response.json().catch(() => ({}))).error : 'No connection.';
      setMessage(`Used the standard template. ${reason ?? ''}`);
    }
  });

  const post = () => task(async () => {
    if (!channel) return setMessage('Choose a channel in step 1.');
    if (!video || video.expires <= Date.now()) return setMessage('Create a video first.');
    if (!meta.title.trim()) return setMessage('Add a title first.');
    if (!rights) return setMessage('Tick the rights box first.');
    const token = await youtubeToken(clientId, channel.account);
    const actual = await myChannel(token);
    if (actual.id !== channel.id) throw new Error(`You picked ${actual.name} in Google, not ${channel.name}.`);
    setMessage(`Uploading ${video.name} to ${channel.name}…`);
    const result = await upload(token, video.blob, meta, setProgress);
    const note = meta.visibility === 'public' ? ' If it shows as private, your Google project still needs YouTube\'s API audit.' : '';
    setMessage(`Uploaded: https://youtu.be/${result.id}${note}`);
    setRights(false);
  });

  return (
    <Window title="Describe & post" step={4} tone="lime">
      <p className="target">Posting to: <strong>{channel ? `${channel.name} (${channel.account})` : 'no channel chosen'}</strong></p>
      <div className="pair even">
        <div>
          <label>A few words about this audio
            <textarea rows={3} maxLength={600} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. soft flute love theme, good for a morning alarm" />
          </label>
          <label>Language
            <select value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
              {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <button onClick={write} disabled={busy}>✦ Write description with AI</button>
          <label>Video to post
            <select value={video?.id ?? ''} onChange={(e) => setVideoId(Number(e.target.value))}>
              {videos.length === 0 && <option value="">None yet</option>}
              {videos.map((v) => <option key={v.id} value={v.id}>{v.name} ({new Date(v.id).toLocaleTimeString()})</option>)}
            </select>
          </label>
        </div>
        <div>
          <label>YouTube title<input value={meta.title} maxLength={100} onChange={(e) => set({ title: e.target.value })} /></label>
          <label>Description<textarea rows={7} maxLength={4900} value={meta.description} onChange={(e) => set({ description: e.target.value })} /></label>
          <label>Tags (comma separated)<input value={meta.tags} maxLength={450} onChange={(e) => set({ tags: e.target.value })} /></label>
        </div>
      </div>
      <fieldset>
        <legend>Who can see it</legend>
        {(['private', 'public'] as const).map((v) => (
          <label key={v} className={`toggle ${meta.visibility === v ? 'on' : ''}`}>
            <input type="radio" name="visibility" checked={meta.visibility === v} onChange={() => set({ visibility: v })} />{v}
          </label>
        ))}
      </fieldset>
      <label className="check"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} />I have the rights to this audio and artwork</label>
      <button className="primary" onClick={post} disabled={busy}>⬆ Post to YouTube</button>
      {progress > 0 && <progress value={progress} />}
      <p role="status">{message}</p>
      <p className="hint">YouTube keeps uploads private until your Google project passes its API audit.</p>
    </Window>
  );
}
