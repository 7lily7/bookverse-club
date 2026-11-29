import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

let client;

export function getClient() {
    const cfg = window.BOOKVERSE_CONFIG;
    if (!client) {
        if (!cfg?.supabaseUrl || !cfg?.supabaseAnonKey)
            throw Error('BookVerse configuration missing');

        client = createClient(
            cfg.supabaseUrl,
            cfg.supabaseAnonKey,
            {
                auth: {
                    persistSession: true,
                    autoRefreshToken: true,
                    detectSessionInUrl: true
                }
            }
        );
    }
    return client;
}
