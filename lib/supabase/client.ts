import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/**
 * Satu-satunya koneksi ke Supabase, berjalan di browser.
 * - Sesi login disimpan di localStorage browser.
 * - flowType "pkce": aman untuk login Google & tautan email di situs statis.
 * - detectSessionInUrl: kode login (?code=...) di URL ditukar menjadi sesi secara otomatis.
 */
export function createClient(): SupabaseClient {
  if (!client) {
    client = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        auth: {
          flowType: "pkce",
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storageKey: "mymoney-auth",
        },
      }
    );
  }
  return client;
}
