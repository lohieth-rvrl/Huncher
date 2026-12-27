'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import VideoMaker from './VideoMaker';
import SavedVideos from './SavedVideos';
import YouTubePanel from './YouTubePanel';
import { listVideos, type SavedVideo } from '@/lib/storage';

export default function Studio({ signedIn, account }: { signedIn: boolean; account: React.ReactNode }) {
  const [videos, setVideos] = useState<SavedVideo[]>([]);
  const [title, setTitle] = useState('');
  const channelPicture = useRef('');
  const setPicture = useCallback((url: string) => { channelPicture.current = url; }, []);
  const refresh = useCallback(() => { listVideos().then(setVideos).catch(() => setVideos([])); }, []);
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 60_000);
    return () => clearInterval(timer);
  }, [refresh]);

  return (
    <>
      <header>
        <h1>Hunchy POP Studio</h1>
        <div className="account">{account ?? <span>Local mode: sign-in is not set up</span>}</div>
      </header>
      <main className="studio">
        <VideoMaker title={title} onTitle={setTitle} channelPicture={channelPicture} onSaved={refresh}>
          <SavedVideos videos={videos} onChange={refresh} />
          <YouTubePanel signedIn={signedIn} videos={videos} songName={title}
            onPicture={setPicture} />
        </VideoMaker>
      </main>
    </>
  );
}
