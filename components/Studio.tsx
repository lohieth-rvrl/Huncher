'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Channels from './Channels';
import VideoMaker from './VideoMaker';
import SavedVideos from './SavedVideos';
import PostPanel from './PostPanel';
import { GOOGLE_CLIENT_ID } from '@/lib/env';
import { listVideos, type SavedVideo } from '@/lib/storage';
import type { Channel } from '@/lib/youtube';

const TICKER = 'CONNECT ★ CHOOSE A CHANNEL ★ DROP YOUR AUDIO ★ MAKE THE VIDEO ★ POST IT ★ ';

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
      <div className="marquee" aria-hidden="true"><div><span>{TICKER.repeat(3)}</span><span>{TICKER.repeat(3)}</span></div></div>
      <header>
        <h1 className="glitch" data-text="HUNCHER">HUNCHER</h1>
        <p className="tag">Hunchy POP Studio</p>
        <div className="who">{account ?? <span>Local mode: sign-in is not set up</span>}</div>
      </header>
      <main>
        <Channels signedIn={signedIn} clientId={clientId} selected={channel} onSelect={setChannel}
          onClientId={(value) => { setClientId(value); localStorage.setItem('cid', value); }} />
        <div className="work">
          <VideoMaker title={title} onTitle={setTitle} channelPicture={channelPicture} onSaved={refresh}>
            <SavedVideos videos={videos} onChange={refresh} />
          </VideoMaker>
          <PostPanel clientId={clientId} channel={channel} videos={videos} songName={title} />
        </div>
      </main>
    </>
  );
}
