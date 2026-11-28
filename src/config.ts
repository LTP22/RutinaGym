/**
 * Public configuration. The Supabase publishable key is safe to ship: every row is protected by
 * row-level security (each user can only read and write their own data).
 * Override per environment with VITE_SUPABASE_URL / VITE_SUPABASE_KEY.
 */
export const config = {
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "https://ztbyusajfiwwynpukcew.supabase.co",
  supabaseKey: (import.meta.env.VITE_SUPABASE_KEY as string | undefined) ?? "sb_publishable_19DDwzqhihUWXoCFg_YgvQ_XiidJfFH",
};
export const hasCloud = () => !!(config.supabaseUrl && config.supabaseKey);
