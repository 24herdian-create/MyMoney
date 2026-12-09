/** Awalan alamat situs, mis. "/mymoney" di GitHub Pages. Kosong bila di root domain. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** Alamat file di folder public/, mis. asset("/icon.svg") → "/mymoney/icon.svg" */
export function asset(path: string): string {
  return BASE + path;
}

/** Alamat lengkap halaman situs ini, mis. untuk redirect login: siteUrl("/auth/callback/") */
export function siteUrl(path: string): string {
  return window.location.origin + BASE + path;
}
