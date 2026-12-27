export type Channel = { id: string; name: string; picture: string };
export type Metadata = { title: string; description: string; tags: string; visibility: 'private' | 'unlisted' | 'public' };

type TokenClient = { requestAccessToken: () => void };
type GoogleSdk = {
  accounts: { oauth2: { initTokenClient: (config: {
    client_id: string; scope: string; prompt: string;
    callback: (r: { access_token?: string; error?: string }) => void;
    error_callback: (e: { type: string }) => void;
  }) => TokenClient } };
};
declare global { interface Window { google?: GoogleSdk } }

/** Opens Google's account chooser. The short-lived token stays in memory only. */
export function getToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!clientId) return reject(new Error('Add your Google Client ID first.'));
    if (!window.google) return reject(new Error('Google sign-in has not loaded yet. Try again.'));
    window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      prompt: 'select_account',
      scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly',
      callback: (r) => (r.access_token ? resolve(r.access_token) : reject(new Error(r.error ?? 'Sign-in failed.'))),
      error_callback: (e) => reject(new Error(e.type === 'popup_closed' ? 'Sign-in window was closed.' : e.type)),
    }).requestAccessToken();
  });
}

export async function myChannel(token: string): Promise<Channel> {
  const response = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await response.json();
  const item = data.items?.[0];
  if (!item) throw new Error(data.error?.message ?? 'No YouTube channel found on this account.');
  return { id: item.id, name: item.snippet.title, picture: item.snippet.thumbnails.medium.url };
}

/** Resumable upload. Returns the video ID and the visibility YouTube actually applied. */
export async function upload(token: string, blob: Blob, meta: Metadata, onProgress: (fraction: number) => void) {
  const start = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Upload-Content-Type': blob.type,
      'X-Upload-Content-Length': String(blob.size),
    },
    body: JSON.stringify({
      snippet: {
        title: meta.title,
        description: meta.description,
        tags: meta.tags.split(',').map((s) => s.trim()).filter(Boolean),
        categoryId: '10',
      },
      status: { privacyStatus: meta.visibility, selfDeclaredMadeForKids: false },
    }),
  });
  if (!start.ok) throw new Error((await start.json()).error?.message ?? 'YouTube refused the upload.');
  const location = start.headers.get('Location');
  if (!location) throw new Error('YouTube did not return an upload address.');

  return new Promise<{ id: string; visibility: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', location);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection.'));
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 300) return reject(new Error(data.error?.message ?? 'Upload failed.'));
        resolve({ id: data.id, visibility: data.status?.privacyStatus ?? meta.visibility });
      } catch {
        reject(new Error('YouTube sent an unreadable reply.'));
      }
    };
    xhr.send(blob);
  });
}
