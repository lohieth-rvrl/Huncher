export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
/** Without Supabase the app runs in "local mode": no sign-in, channels kept in this browser. */
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);
