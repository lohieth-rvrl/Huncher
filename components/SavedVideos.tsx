'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { deleteVideo, type SavedVideo } from '@/lib/storage';

function Item({ video, onChange }: { video: SavedVideo; onChange: () => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const next = URL.createObjectURL(video.blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
    // The blob for an id never changes; refreshes must not restart playback.
  }, [video.id]);
  return (
    <div className="saved">
      <video src={url || undefined} controls preload="metadata" />
      <Link className="button primary" href={`/post?video=${video.id}`}>Upload to a channel →</Link>
      <a href={url} download={video.name}>Download {video.name}</a>
      <button onClick={async () => { await deleteVideo(video.id); onChange(); }}>Delete</button>
      <div className="hint">Removed after {new Date(video.expires).toLocaleString()}</div>
    </div>
  );
}

export default function SavedVideos({ videos, onChange }: { videos: SavedVideo[]; onChange: () => void }) {
  return (
    <div>
      <h3>Saved videos</h3>
      {videos.length === 0 && <p className="hint">Nothing yet. Videos are stored only in this browser.</p>}
      {videos.map((v) => <Item key={v.id} video={v} onChange={onChange} />)}
    </div>
  );
}
