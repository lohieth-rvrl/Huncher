export type Channel = { id: string; name: string; picture: string; account: string };
export type Metadata = { title: string; description: string; tags: string; visibility: 'private' | 'public' };

type TokenClient = { requestAccessToken: () => void };
type GoogleSdk = {
  accounts: { oauth2: { initTokenClient: (config: {
    client_id: string; scope: string; prompt: string; login_hint?: string;
    callback: (r: { access_token?: string; error?: string }) => void;
    error_callback: (e: { type: string }) => void;
  }) => TokenClient } };
};
declare global { interface Window { google?: GoogleSdk } }

const YOUTUBE_SCOPES = 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly';

/** Opens Google's account chooser and returns a short-lived token. */
function requestToken(clientId: string, scope: string, hint?: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!clientId) return reject(new Error('Add your Google Client ID first.'));
    if (!window.google) return reject(new Error('Google sign-in has not loaded yet. Try again.'));
    window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope,
      prompt: 'select_account',
      login_hint: hint,
      callback: (r) => (r.access_token ? resolve(r.access_token) : reject(new Error(
        r.error === 'access_denied' ? 'Google refused access. Add this account as a test user (see the list below).' : r.error ?? 'Sign-in failed.'))),
      error_callback: (e) => reject(new Error(
        e.type === 'popup_closed' ? 'Google\'s window closed before finishing. If it showed an error, check the list below.'
        : e.type === 'popup_failed_to_open' ? 'Your browser blocked Google\'s window. Allow pop-ups for this site.'
        : `Google sign-in failed (${e.type}).`)),
    }).requestAccessToken();
  });
}

export const youtubeToken = (clientId: string, account: string) => requestToken(clientId, YOUTUBE_SCOPES, account);

// Tokens live for an hour. Keeping one for this tab avoids a Google window on every upload.
const KEY = 'yt:';
export const rememberToken = (channelId: string, token: string) =>
  sessionStorage.setItem(KEY + channelId, JSON.stringify({ token, expires: Date.now() + 50 * 60_000 }));
export const rememberedToken = (channelId: string): string | null => {
  try {
    const entry = JSON.parse(sessionStorage.getItem(KEY + channelId) ?? 'null');
    return entry && entry.expires > Date.now() ? entry.token : null;
  } catch {
    return null;
  }
};
export const forgetTokens = () => Object.keys(sessionStorage).filter((k) => k.startsWith(KEY)).forEach((k) => sessionStorage.removeItem(k));

/** A token that is confirmed to belong to this channel. Call directly from a click. */
export async function channelToken(clientId: string, channel: Channel): Promise<string> {
  const cached = rememberedToken(channel.id);
  if (cached) return cached;
  const token = await youtubeToken(clientId, channel.account);
  const actual = await myChannel(token);
  if (actual.id !== channel.id) throw new Error(`You picked ${actual.name} in Google, not ${channel.name}.`);
  rememberToken(channel.id, token);
  return token;
}

/** Asks only who the person is, to add a Google account to the list. */
export async function pickAccount(clientId: string): Promise<string> {
  const token = await requestToken(clientId, 'openid email');
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${token}` } });
  const data = await response.json();
  if (!response.ok || !data.email) throw new Error('Google did not share the account email.');
  return String(data.email).toLowerCase();
}

export async function myChannel(token: string): Promise<Omit<Channel, 'account'>> {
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
