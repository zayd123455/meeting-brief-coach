// Public settings for the page. The Supabase publishable key is made to be
// public (row level security protects the data), so it is fine to commit.
// No other key ever goes in this repo.
const SUPABASE_URL = "https://cmnqwvrxejhbvyfgkzrq.supabase.co";
const SUPABASE_KEY = "sb_publishable_e_9d8hOr2W8mBETy4kCqpA_RWaQN7AY";

// One shared Supabase client, used by auth.js, sources.js and briefs.js.
// `supabase` is the global the CDN script defines.
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
