'use client';
import { useCallback, useEffect, useState } from 'react';
import { listVideos, type SavedVideo } from '@/lib/storage';

export function useVideos() {
  const [videos, setVideos] = useState<SavedVideo[]>([]);
  const refresh = useCallback(() => { listVideos().then(setVideos).catch(() => setVideos([])); }, []);
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 60_000);
    return () => clearInterval(timer);
  }, [refresh]);
  return { videos, refresh };
}
