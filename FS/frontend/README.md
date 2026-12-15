# Soto Ayam Sulthan

Frontend React untuk mencatat penjualan dan pengeluaran warung. Pemilik bisa memilih rentang tanggal di dashboard untuk melihat omzet, biaya, dan laba bersih. Analisis AI menggunakan periode yang sama dengan laporan.

## Menjalankan aplikasi

Gunakan Node.js 22.12+ atau 24. Dari root repository, jalankan

```sh
cd FS/frontend
npm ci
npm run dev:demo
```

Buka [localhost:5174](http://localhost:5174) untuk mencoba aplikasi dengan data contoh. Mode demo bisa berjalan tanpa Express dan akun Google.

Untuk menjalankan tes, gunakan `npm test`. Untuk membuat build produksi, gunakan `npm run build`.

## Menghubungkan frontend ke Express

Buat file `.env.local` di folder `FS/frontend`. Sesuaikan alamat server jika Express berjalan di port lain.

```dotenv
VITE_API_URL=http://localhost:3000
VITE_USE_MOCK=false
```

Jalankan `npm run dev`. Kalau sebelumnya menjalankan demo, hentikan dulu dengan Ctrl+C. Perintah `npm run dev:demo` selalu memakai data contoh meskipun `VITE_USE_MOCK` sudah diatur ke `false`.

**Riwayat transaksi, pembelian bahan baku, stok, dan riwayat analisis masih memakai data lokal di kedua mode.** Saat menguji penyimpanan penjualan dan biaya di server, cek respons API dan data di database. Halaman riwayat belum bisa dipakai untuk memverifikasi hasilnya.

## API yang dipakai frontend

Pemanggilan API ada di [src/api/services.js](src/api/services.js). Konfigurasi Axios ada di [src/api/axios.js](src/api/axios.js).

### Login pemilik

Frontend membuka `GET /api/auth/google` untuk memulai login. Setelah Google mengembalikan pengguna ke `GET /api/auth/callback`, Express perlu mencocokkan UUID pengguna Supabase dengan `OWNER_USER_ID` di server. Hanya pemilik yang mendapat cookie sesi HttpOnly. Untuk akun lain, arahkan kembali ke `/login?error=not_owner` tanpa membuat sesi.

Axios mengirim cookie lewat `withCredentials`. Jika frontend dan Express berbeda origin, izinkan origin frontend secara eksplisit di konfigurasi CORS Express dan aktifkan credentials. Gunakan nama host yang konsisten di kedua aplikasi.

Frontend membaca sesi lewat `GET /api/auth/session`. Jika sesi aktif, respons yang diharapkan adalah HTTP 200 dengan bentuk berikut.

```json
{
  "user": {
    "email": "pemilik@example.com",
    "role": "owner",
    "provider": "google"
  }
}
```

Tanpa sesi, server mengembalikan HTTP 401. Saat pemilik keluar, `POST /api/auth/logout` menghapus sesi dan cookie. Express tetap perlu memeriksa akses pemilik pada setiap endpoint keuangan dan AI.

### Penjualan dan biaya

| Endpoint | Field yang dikirim |
| --- | --- |
| `POST /api/penjualan` | `tanggal`, `total_pendapatan`, `catatan` |
| `POST /api/operasional` | `tanggal`, `nama_biaya`, `nominal`, `catatan` |

### Laporan dan analisis

Dashboard dan halaman analisis mengirim `from` dan `to` dalam format `YYYY-MM-DD`. Kedua tanggal ikut dihitung dengan zona waktu Asia/Jakarta. Untuk laporan satu hari, nilai keduanya sama.

Contoh respons `GET /api/ringkasan?from=2026-12-01&to=2026-12-01`

```json
{
  "from": "2026-12-01",
  "to": "2026-12-01",
  "granularitas": "harian",
  "data": [
    {
      "tanggal": "2026-12-01",
      "total_pemasukan": 500000,
      "total_pembelian_bahan": 200000,
      "total_biaya_operasional": 50000
    }
  ]
}
```

Hitung setiap jenis transaksi berdasarkan tanggal pencatatannya agar biaya bulanan tidak terhitung berulang setiap hari. Jika tidak ada transaksi, kirim `"data": []`. Permintaan tanpa parameter tetap digunakan untuk rekap bulanan.

Frontend memeriksa periode ringkasan sebelum meminta analisis. Respons analisis juga perlu menyertakan tanggal yang benar-benar dipakai dalam perhitungan.

Contoh respons `GET /api/ai-kesimpulan?from=2026-12-01&to=2026-12-01`

```json
{
  "from": "2026-12-01",
  "to": "2026-12-01",
  "kesimpulan": "Warung mencatat laba bersih Rp250.000."
}
```

## Endpoint

Daftar ini mengikuti fungsi yang masih memakai data lokal di [services.js](src/api/services.js). Untuk respons daftar, frontend mengharapkan bentuk `{ "data": [...] }`.

| Fitur | Usulan endpoint | Data yang diperlukan |
| --- | --- | --- |
| Riwayat transaksi | `GET /api/penjualan`, `GET /api/operasional` | Filter `from` dan `to`, ID, tanggal, nominal, nama biaya jika ada, dan catatan |
| Pembelian bahan | `GET /api/bahan-baku`, `POST /api/bahan-baku` | Tanggal, `nama_bahan`, `jumlah`, `satuan`, dan harga total di field `harga` |
| Stok | `GET /api/stok` | `nama`, `jumlah`, `satuan`, `minimum` |
| Riwayat analisis | `GET /api/riwayat-ai` | `id`, `tanggal`, `dari`, `sampai`, `kesimpulan` |

Saat menguji pembelian bahan, pastikan satu pembelian menambah stok satu kali dan masuk ke laporan pengeluaran satu kali. Coba juga rentang lintas bulan dan hari tanpa penjualan, lalu cocokkan hasil laporan dengan angka yang dipakai untuk analisis.
