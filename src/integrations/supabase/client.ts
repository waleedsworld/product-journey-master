import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Configuration is read from Vite env vars when available, and falls back to the
// project's public defaults so the app keeps working out of the box. The anon key
// is a public, row-level-security-scoped key (safe for the browser) — never put a
// service-role key here.
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ?? "https://tylpifixgpoxonedjyzo.supabase.co";

const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR5bHBpZml4Z3BveG9uZWRqeXpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ2MzEzODcsImV4cCI6MjA1MDIwNzM4N30.skZWTBt_a-Pj00805Vtbom78hGf3nU4z5NVRyVzuCbM";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
});