export type SavedVideo = { id: number; name: string; blob: Blob; expires: number };

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('studio', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('v', { keyPath: 'id' });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('v', mode);
      const request = fn(tx.objectStore('v'));
      tx.oncomplete = () => { open.result.close(); resolve(request.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error); };
    };
  });
}

export const saveVideo = (video: SavedVideo) => run('readwrite', (s) => s.put(video));
export const deleteVideo = (id: number) => run('readwrite', (s) => s.delete(id));

/** Newest first. Expired videos are removed. */
export async function listVideos(): Promise<SavedVideo[]> {
  const all = await run<SavedVideo[]>('readonly', (s) => s.getAll());
  const now = Date.now();
  await Promise.all(all.filter((v) => v.expires <= now).map((v) => deleteVideo(v.id)));
  return all.filter((v) => v.expires > now).sort((a, b) => b.id - a.id);
}
