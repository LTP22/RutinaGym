import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config, hasCloud } from "@/config";

let client: SupabaseClient | null = null;
/** Lazily created Supabase client, or null when the app runs without cloud. */
export function supabase(): SupabaseClient | null {
  if (!hasCloud()) return null;
  if (!client) client = createClient(config.supabaseUrl, config.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}
/** Tests only. */
export function setSupabaseClient(c: SupabaseClient | null) {
  client = c;
}
