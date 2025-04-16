import { createClient } from '@supabase/supabase-js';

// We're in a Node.js environment for API routes, so no need for React Native URL polyfill
// This ensures we use Node's native URL implementation

// Server-side Supabase client (no React Native dependencies)
export const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
); 