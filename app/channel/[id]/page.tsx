'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Section from '@/components/Section';
import { useSession } from '@/components/Session';
import { loadDashboard, type Dashboard } from '@/lib/dashboard';
import { channelToken, rememberedToken } from '@/lib/youtube';

const num = (n: number) => n.toLocaleString('en-IN');

export default function ChannelPage() {
  const { id } = useParams<{ id: string }>();
  const { channels, clientId } = useSession();
  const channel = channels.find((c) => c.id === id);
  const [data, setData] = useState<Dashboard | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    if (!channel) return;
    setBusy(true);
    setMessage('');
    try {
      setData(await loadDashboard(await channelToken(clientId, channel)));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not load the channel.');
    } finally {
      setBusy(false);
    }
  }, [channel, clientId]);

  useEffect(() => {
    setData(null);
    if (channel && rememberedToken(channel.id)) void load();
  }, [channel, load]);

  if (!channel) {
    return <main className="center"><div className="panel"><h1 className="small-title">Channel not connected</h1><Link className="button" href="/connect">Connect it</Link></div></main>;
  }

  return (
    <main>
      <header className="grid">
        <h1 style={{ gridColumn: '1 / -1', fontSize: 'clamp(40px,8vw,104px)', overflowWrap: 'anywhere' }}>{channel.name}</h1>
      </header>
      <Section title="Overview" step={1}>
        <p>Connected through {channel.account}</p>
        <button onClick={load} disabled={busy}>{busy ? 'Loading…' : data ? 'Refresh' : 'Load channel data →'}</button>
        <a className="button" href={`https://studio.youtube.com/channel/${channel.id}`} target="_blank" rel="noreferrer">Open YouTube Studio</a>
        <p role="status">{message}</p>
        {data && (
          <>
            <dl className="stats">
              <div><dt>Subscribers</dt><dd>{data.subscribers === null ? 'Hidden' : num(data.subscribers)}</dd></div>
              <div><dt>Total views</dt><dd>{num(data.views)}</dd></div>
              <div><dt>Videos</dt><dd>{num(data.videoCount)}</dd></div>
            </dl>
            <h3>Last 28 days</h3>
            {data.recent ? (
              <dl className="stats">
                <div><dt>Views</dt><dd>{num(data.recent.views)}</dd></div>
                <div><dt>Watch hours</dt><dd>{num(data.recent.watchHours)}</dd></div>
                <div><dt>Net subscribers</dt><dd>{num(data.recent.netSubscribers)}</dd></div>
              </dl>
            ) : <p className="hint">Not available. Enable the YouTube Analytics API in Google Cloud, then refresh.</p>}
          </>
        )}
      </Section>
      {data && (
        <Section title="Latest videos" step={2}>
          {data.videos.length === 0 ? <p>No videos on this channel yet.</p> : (
            <div className="scroll">
              <table>
                <thead><tr><th>Video</th><th>Visibility</th><th>Date</th><th>Views</th><th>Likes</th><th>Comments</th><th>Manage</th></tr></thead>
                <tbody>
                  {data.videos.map((v) => (
                    <tr key={v.id}>
                      <td><div className="title"><img src={v.thumbnail} alt="" width={80} height={45} />{v.title}</div></td>
                      <td>{v.visibility}</td>
                      <td>{new Date(v.published).toLocaleDateString('en-IN')}</td>
                      <td>{num(v.views)}</td>
                      <td>{num(v.likes)}</td>
                      <td>{num(v.comments)}</td>
                      <td><a href={`https://studio.youtube.com/video/${v.id}/edit`} target="_blank" rel="noreferrer">Edit</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}
    </main>
  );
}
