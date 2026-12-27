'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Channels from './Channels';
import VideoMaker from './VideoMaker';
import SavedVideos from './SavedVideos';
import PostPanel from './PostPanel';
import { GOOGLE_CLIENT_ID } from '@/lib/env';
import { listVideos, type SavedVideo } from '@/lib/storage';
import type { Channel } from '@/lib/youtube';

export default function Studio({ signedIn, account }: { signedIn: boolean; account: React.ReactNode }) {
  const [videos, setVideos] = useState<SavedVideo[]>([]);
  const [title, setTitle] = useState('');
  const [channel, setChannel] = useState<Channel | null>(null);
  const [clientId, setClientId] = useState(GOOGLE_CLIENT_ID);
  const channelPicture = useRef('');
  const refresh = useCallback(() => { listVideos().then(setVideos).catch(() => setVideos([])); }, []);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) setClientId(localStorage.getItem('cid') ?? '');
    refresh();
    const timer = setInterval(refresh, 60_000);
    return () => clearInterval(timer);
  }, [refresh]);
  useEffect(() => { channelPicture.current = channel?.picture ?? ''; }, [channel]);

  return (
    <>
      <header className="grid">
        <h1>Huncher.</h1>
        <p className="lead">Audio and one image in.<br />A video on your channel out.</p>
        <div className="who">{account ?? <span>Local mode: sign-in is not set up</span>}</div>
      </header>
      <main>
        <Channels signedIn={signedIn} clientId={clientId} selected={channel} onSelect={setChannel}
          onClientId={(value) => { setClientId(value); localStorage.setItem('cid', value); }} />
        <VideoMaker title={title} onTitle={setTitle} channelPicture={channelPicture} onSaved={refresh}>
          <SavedVideos videos={videos} onChange={refresh} />
        </VideoMaker>
        <PostPanel clientId={clientId} channel={channel} videos={videos} songName={title} />
      </main>
    </>
  );
}
