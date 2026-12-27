import { hasSupabase } from './env';
import { supabaseBrowser } from './supabase-browser';
import type { Channel } from './youtube';

const read = (): Channel[] => {
  try { return JSON.parse(localStorage.getItem('channels-v2') || '[]'); } catch { return []; }
};

export async function listChannels(signedIn: boolean): Promise<Channel[]> {
  if (!signedIn || !hasSupabase) return read();
  const { data, error } = await supabaseBrowser().from('channels').select('channel_id,name,picture_url').order('created_at');
  if (error) throw new Error(error.message);
  return data.map((r) => ({ id: r.channel_id, name: r.name, picture: r.picture_url ?? '' }));
}

export async function saveChannel(signedIn: boolean, c: Channel) {
  if (!signedIn || !hasSupabase) {
    localStorage.setItem('channels-v2', JSON.stringify([...read().filter((x) => x.id !== c.id), c]));
    return;
  }
  const { error } = await supabaseBrowser().from('channels')
    .upsert({ channel_id: c.id, name: c.name, picture_url: c.picture }, { onConflict: 'user_id,channel_id' });
  if (error) throw new Error(error.message);
}

export async function removeChannel(signedIn: boolean, id: string) {
  if (!signedIn || !hasSupabase) {
    localStorage.setItem('channels-v2', JSON.stringify(read().filter((x) => x.id !== id)));
    return;
  }
  const { error } = await supabaseBrowser().from('channels').delete().eq('channel_id', id);
  if (error) throw new Error(error.message);
}
