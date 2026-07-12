import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://pdegsprcmgcquvmuwozw.supabase.co';
const supabaseAnonKey = 'sb_publishable_hhGmAX6pag0m3U_0mEOCCw_JdANoE5k';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
