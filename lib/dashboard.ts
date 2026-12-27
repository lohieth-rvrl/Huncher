export type VideoRow = {
  id: string; title: string; thumbnail: string; published: string; visibility: string;
  views: number; likes: number; comments: number;
};
export type Dashboard = {
  subscribers: number | null; views: number; videoCount: number;
  recent: { views: number; watchHours: number; netSubscribers: number } | null;
  videos: VideoRow[];
};

async function get(token: string, url: string) {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error?.message ?? 'YouTube request failed.'), { status: response.status });
  return data;
}

const API = 'https://www.googleapis.com/youtube/v3';
const day = (d: Date) => d.toISOString().slice(0, 10);

/** Watch figures for the last 28 days. Optional: needs the YouTube Analytics API switched on. */
async function recentFigures(token: string): Promise<Dashboard['recent']> {
  const end = new Date();
  const start = new Date(end.getTime() - 28 * 86_400_000);
  const query = new URLSearchParams({
    ids: 'channel==MINE', startDate: day(start), endDate: day(end),
    metrics: 'views,estimatedMinutesWatched,subscribersGained,subscribersLost',
  });
  try {
    const data = await get(token, `https://youtubeanalytics.googleapis.com/v2/reports?${query}`);
    const [views = 0, minutes = 0, gained = 0, lost = 0] = data.rows?.[0] ?? [];
    return { views, watchHours: Math.round(minutes / 6) / 10, netSubscribers: gained - lost };
  } catch {
    return null;
  }
}

async function latestVideos(token: string, uploads: string): Promise<VideoRow[]> {
  let list;
  try {
    list = await get(token, `${API}/playlistItems?part=contentDetails&maxResults=25&playlistId=${uploads}`);
  } catch (error) {
    if ((error as { status?: number }).status === 404) return []; // a channel with no uploads
    throw error;
  }
  const ids = list.items.map((i: { contentDetails: { videoId: string } }) => i.contentDetails.videoId);
  if (!ids.length) return [];
  const data = await get(token, `${API}/videos?part=snippet,statistics,status&id=${ids.join(',')}`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return data.items.map((v: any) => ({
    id: v.id,
    title: v.snippet.title,
    thumbnail: v.snippet.thumbnails.default?.url ?? '',
    published: v.snippet.publishedAt,
    visibility: v.status.privacyStatus,
    views: Number(v.statistics.viewCount ?? 0),
    likes: Number(v.statistics.likeCount ?? 0),
    comments: Number(v.statistics.commentCount ?? 0),
  }));
}

export async function loadDashboard(token: string): Promise<Dashboard> {
  const data = await get(token, `${API}/channels?part=statistics,contentDetails&mine=true`);
  const channel = data.items?.[0];
  if (!channel) throw new Error('No YouTube channel found.');
  const [videos, recent] = await Promise.all([
    latestVideos(token, channel.contentDetails.relatedPlaylists.uploads),
    recentFigures(token),
  ]);
  const s = channel.statistics;
  return {
    subscribers: s.hiddenSubscriberCount ? null : Number(s.subscriberCount),
    views: Number(s.viewCount),
    videoCount: Number(s.videoCount),
    recent,
    videos,
  };
}
