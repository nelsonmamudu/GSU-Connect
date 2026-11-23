import { createClient } from '@supabase/supabase-js';
import { installMediaStorage } from './mediaStorage';
import { configureMediaUploads } from './uploadMedia';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
  );
}

// Public media buckets are written to B2 and served from the media CDN; the
// router leaves auth, database and private buckets on Supabase.
export const supabase = installMediaStorage(
  createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 20,
      },
    },
  })
);

// Media uploads are signed for the signed-in user, so the presign call needs
// their access token.
configureMediaUploads(async () => {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
});
