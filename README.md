# Cashflow

Aplikasi pencatat keuangan personal berbasis React, TypeScript, dan Vite.

## Fitur

- Ringkasan saldo, pemasukan, dan pengeluaran.
- Grafik arus kas enam bulan terakhir.
- Tambah, cari, filter, dan hapus transaksi.
- Edit nama dan email profil.
- Pilih periode bulanan dan ganti tema terang/gelap.
- Data transaksi dan profil akun disimpan di Supabase; preferensi tema disimpan di browser.
- Tampilan responsif untuk desktop dan layar ponsel.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

## Menghubungkan Supabase

1. Di Supabase Dashboard, buka **Project Settings → API** dan salin **Project URL** serta **Publishable key** (atau legacy `anon` key).
2. Salin `.env.example` menjadi `.env`, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`. Jangan gunakan atau membagikan `service_role` key.
3. Jalankan SQL pada `supabase/migrations/20261214000000_create_transactions.sql` melalui **SQL Editor** Supabase.
4. Di Supabase Dashboard, aktifkan **Anonymous Sign-Ins** pada pengaturan provider Auth.
5. Mulai ulang Vite (`npm run dev`). Aplikasi membuat sesi tamu otomatis dan langsung membuka dashboard tanpa halaman login/daftar.

Tabel transaksi memakai Row Level Security (RLS), sehingga sesi tamu hanya dapat membaca dan mengubah transaksinya sendiri. Sesi tamu terikat pada browser ini; jika data browser dihapus atau berpindah perangkat, akses ke transaksi sesi tersebut tidak dapat dipulihkan.

Skema tabel `transactions` yang dipakai aplikasi: `id`, `user_id`, `title`, `type`, `amount`, `category`, `date`, dan `created_at`.

Untuk memeriksa tipe dan membuat build produksi:

```bash
npm run build
npm run lint
```

Saat pertama dibuka, aplikasi menampilkan beberapa transaksi contoh. Aplikasi ini merupakan web app dan belum dikemas sebagai file APK Android.
