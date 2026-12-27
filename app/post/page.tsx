'use client';
import { Suspense } from 'react';
import PostPanel from '@/components/PostPanel';
import { useVideos } from '@/components/useVideos';

export default function Post() {
  const { videos } = useVideos();
  return (
    <main>
      <header className="grid"><h1>Upload.</h1><p className="lead">Choose the channel, check the details, post.</p></header>
      <Suspense><PostPanel videos={videos} /></Suspense>
    </main>
  );
}
