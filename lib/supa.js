import { createClient } from '@supabase/supabase-js';
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const db = U && K ? createClient(U, K) : null;
