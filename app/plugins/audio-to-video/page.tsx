'use client';
import { useState } from 'react';
import Link from 'next/link';
import SavedVideos from '@/components/SavedVideos';
import VideoMaker from '@/components/VideoMaker';
import { useSession } from '@/components/Session';
import { useVideos } from '@/components/useVideos';

export default function AudioToVideo() {
  const { channels } = useSession();
  const { videos, refresh } = useVideos();
  const [title, setTitle] = useState('');
  const [made, setMade] = useState(0);
  return (
    <main>
      <header className="grid"><h1>Create.</h1><p className="lead"><Link href="/plugins">← Plugins</Link><br />Turn your audio and image into a video.</p></header>
      <VideoMaker title={title} onTitle={setTitle} channels={channels} onSaved={(id) => { setMade(id); refresh(); }}>
        {made > 0 && <p><Link className="button" href={`/post?video=${made}`}>Upload this video →</Link></p>}
        <SavedVideos videos={videos} onChange={refresh} />
      </VideoMaker>
    </main>
  );
}
