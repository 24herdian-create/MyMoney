# MyMoney — Versi Statis (tanpa backend sendiri)

Tampilan dan fitur sama persis dengan versi sebelumnya, tetapi **tidak ada server yang perlu dijalankan**:

- `npm run build` menghasilkan folder **`out/`** berisi HTML/CSS/JS biasa.
- Folder itu bisa ditaruh di hosting statis gratis: **GitHub Pages** (workflow sudah disiapkan),
  Cloudflare Pages, atau Netlify.
- Database & login memakai **Supabase** (open source), dipanggil langsung dari browser.
  Keamanan data dijamin Row Level Security di database.

## Menjalankan di komputer
```bash
npm install
cp .env.example .env.local   # isi URL & publishable key Supabase, BASE_PATH dikosongkan
npm run dev                  # http://localhost:3000
npm run build && npm run preview   # coba hasil statis di http://localhost:3000
```
Jalankan `supabase/schema.sql` di Supabase → SQL Editor sebelum pertama kali dipakai.

## Deploy ke GitHub Pages (otomatis)
1. Push proyek ini ke repository GitHub (publik, atau privat dengan paket GitHub berbayar).
2. **Settings → Pages → Source: GitHub Actions**.
3. **Settings → Secrets and variables → Actions → Variables**, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_BASE_PATH` = `/nama-repo` (mis. `/mymoney`)
4. Push ke `main` → workflow `.github/workflows/deploy.yml` membangun & menayangkan situs.
5. Daftarkan `https://<user>.github.io/<repo>/**` di Supabase (Redirect URLs) dan
   `https://<user>.github.io` di Google OAuth (Authorized JavaScript origins).

## Apa yang berbeda dari versi server
| Versi server (Vercel) | Versi statis |
|---|---|
| `middleware.ts` memeriksa login di server | `app/(app)/layout.tsx` memeriksa sesi di browser |
| `app/auth/callback/route.ts` (route handler) | `app/auth/callback/page.tsx` (halaman biasa) |
| `@supabase/ssr`, sesi di cookie | `@supabase/supabase-js`, sesi di localStorage |
| Butuh hosting Node.js | Cukup hosting file statis |

## Struktur
```
app/(auth)/        masuk, daftar, lupa kata sandi
app/(app)/         beranda, transaksi, aset, anggaran, hutang, target, laporan, kategori, pengaturan
app/auth/callback/ tujuan kembali setelah login Google / tautan email
components/        kerangka aplikasi, form transaksi, grafik, UI
lib/               akses data Supabase, statistik, anggaran, format, base path
supabase/schema.sql
.github/workflows/deploy.yml
```
