import { hasSupabase } from './env';
import { supabaseBrowser } from './supabase-browser';
import type { Channel } from './youtube';

type Library = { accounts: string[]; channels: Channel[] };

// Without Supabase (local mode) the list is kept in this browser.
const read = (): Library => {
  try {
    const data = JSON.parse(localStorage.getItem('library') || '{}');
    return { accounts: data.accounts ?? [], channels: data.channels ?? [] };
  } catch {
    return { accounts: [], channels: [] };
  }
};
const write = (data: Library) => localStorage.setItem('library', JSON.stringify(data));
const check = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message); };

export async function loadLibrary(signedIn: boolean): Promise<Library> {
  if (!signedIn || !hasSupabase) return read();
  const db = supabaseBrowser();
  const [accounts, channels] = await Promise.all([
    db.from('google_accounts').select('email').order('created_at'),
    db.from('channels').select('channel_id,name,picture_url,account_email').order('created_at'),
  ]);
  check(accounts);
  check(channels);
  return {
    accounts: accounts.data!.map((r) => r.email),
    channels: channels.data!.map((r) => ({ id: r.channel_id, name: r.name, picture: r.picture_url ?? '', account: r.account_email })),
  };
}

export async function saveAccount(signedIn: boolean, email: string) {
  if (!signedIn || !hasSupabase) {
    const data = read();
    return write({ ...data, accounts: [...new Set([...data.accounts, email])] });
  }
  check(await supabaseBrowser().from('google_accounts').upsert({ email }, { onConflict: 'user_id,email' }));
}

export async function removeAccount(signedIn: boolean, email: string) {
  if (!signedIn || !hasSupabase) {
    const data = read();
    return write({ accounts: data.accounts.filter((a) => a !== email), channels: data.channels.filter((c) => c.account !== email) });
  }
  const db = supabaseBrowser();
  check(await db.from('channels').delete().eq('account_email', email));
  check(await db.from('google_accounts').delete().eq('email', email));
}

export async function saveChannel(signedIn: boolean, c: Channel) {
  if (!signedIn || !hasSupabase) {
    const data = read();
    return write({ ...data, channels: [...data.channels.filter((x) => x.id !== c.id), c] });
  }
  check(await supabaseBrowser().from('channels').upsert(
    { channel_id: c.id, name: c.name, picture_url: c.picture, account_email: c.account },
    { onConflict: 'user_id,channel_id' },
  ));
}

export async function removeChannel(signedIn: boolean, id: string) {
  if (!signedIn || !hasSupabase) {
    const data = read();
    return write({ ...data, channels: data.channels.filter((c) => c.id !== id) });
  }
  check(await supabaseBrowser().from('channels').delete().eq('channel_id', id));
}
