import { createClient } from '@supabase/supabase-js';

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// TEMP: print the project URL so we know exactly where we're logging in
if (typeof window !== 'undefined') {
  console.log('[SUPABASE URL]', supabaseUrl);
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
