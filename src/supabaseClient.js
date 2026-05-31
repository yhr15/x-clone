import { createClient } from '@supabase/supabase-js'

// These are injected at build time from environment variables.
// In local dev they come from .env.local (which is gitignored).
// In CI they come from GitHub Actions Secrets.
// The anon key is a PUBLIC client key - it is meant to ship to browsers.
// Real security is enforced by Row Level Security (RLS) policies in Supabase.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null
