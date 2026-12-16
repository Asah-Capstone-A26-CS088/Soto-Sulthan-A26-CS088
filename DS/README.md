# Analisis & Digitalisasi Keuangan UMKM: Warung Soto Ayam Sulthan (Data Science)

Repositori ini berisi dokumentasi, proses pengolahan data (*data wrangling*), analisis eksploratif (*Exploratory Data Analysis*), serta validasi data keuangan harian untuk proyek *capstone* **Asah led by Dicoding** pada UMKM **Warung Soto Ayam Sulthan**.

---

## 1. Latar Belakang & Permasalahan

Sebelumnya, Warung Soto Ayam Sulthan mencatat laporan penjualan dan pengeluaran harian secara manual dalam bentuk pesan teks tidak terstruktur melalui WhatsApp. Metode ini menyulitkan pemilik usaha untuk:

* Memantau tren penjualan harian secara cepat.
* Mengontrol proporsi Harga Pokok Penjualan (COGS) terhadap pendapatan.
* Menghitung laba kotor dan laba bersih secara akurat tanpa risiko salah ketik atau selisih hitung.

**Peran Data Science dalam Solusi:** Menyediakan *dataset* keuangan yang bersih, terstruktur, dan tervalidasi secara matematis sebagai fondasi untuk *dashboard* pemantauan aplikasi web (tim Full-stack) serta bahan acuan pengembangan fitur analitik/prediksi (tim Gen AI).

---

## 2. Pertanyaan Bisnis (Business Questions)

1. Bagaimana performa penjualan harian (porsi dan pendapatan kotor) Warung Soto Ayam Sulthan selama periode pencatatan?
2. Bagaimana komposisi biaya (COGS dan biaya operasional) memengaruhi pencapaian laba kotor dan laba bersih?
3. Pada hari apa saja terjadi fluktuasi penjualan ekstrem atau anomali rasio biaya yang perlu diwaspadai oleh pemilik usaha?

---

## 3. Dataset & Kamus Data (Data Dictionary)

### Sumber & Jenis Data

* **Sumber:** Catatan laporan keuangan harian via WhatsApp dari PIC UMKM Warung Soto Ayam Sulthan (digunakan atas izin PIC untuk keperluan *capstone project*, tanpa memuat data pribadi pelanggan).
* **Jenis Data:** Primer UMKM.
* **Periode:** 1–15 Oktober 2026 (15 hari transaksi).
* **Berkas Utama:**
  * `Laporan_Keuangan_Soto_Sulthan_Oktober_2026.xlsx` (terdiri dari *sheet* `Laporan_Harian` dan `Ringkasan_Akumulasi`).
  * `Laporan_Keuangan_Soto_Sulthan_Oktober_2026 - Laporan_Harian.csv`.

### Struktur Kolom (`Laporan_Harian`)

| Nama Kolom | Tipe Data | Deskripsi | Rumus / Keterangan |
| :--- | :--- | :--- | :--- |
| `Tanggal` | Date (`YYYY-MM-DD`) | Tanggal transaksi harian | Standar internasional (contoh: `2026-10-01`) |
| `Porsi_Soto` | Integer | Jumlah porsi soto yang terjual per hari | Satuan porsi |
| `Pendapatan_Kotor` | Integer | Total pemasukan kotor harian (IDR) | Tanpa simbol mata uang/pemisah ribuan |
| `COGS` | Integer | Biaya bahan baku / Harga Pokok Penjualan harian (IDR) | Nilai numerik murni |
| `Laba_Kotor` | Integer | Keuntungan sebelum biaya operasional (IDR) | `Pendapatan_Kotor - COGS` (`=C2-D2`) |
| `Biaya_Operasional` | Integer | Pengeluaran operasional harian di luar bahan baku (IDR) | Nilai numerik murni |
| `Laba_Bersih` | Integer | Keuntungan bersih harian (IDR) | `Laba_Kotor - Biaya_Operasional` (`=E2-F2`) |

---

## 4. Tahapan Pengolahan Data (Data Wrangling & Validation)

1. **Gathering Data:** Mengumpulkan catatan keuangan mentah dari pesan WhatsApp (1–15 Oktober 2026) dan memindahkannya ke format tabel (*tabular data*).
2. **Assessing & Cleaning Data:**
   * Menghapus simbol mata uang (`Rp`), titik pemisah ribuan, tanda hubung (`,-`), dan satuan teks.
   * Mengonversi seluruh kolom angka dari teks (*string*) menjadi numerik murni (*integer*).
   * Menyeragamkan format penulisan tanggal menjadi `YYYY-MM-DD`.
3. **Spreadsheet Engineering:**
   * Memisahkan struktur menjadi dua *sheet*: `Laporan_Harian` (rincian transaksi harian dengan rumus dinamis pada kolom E dan G) dan `Ringkasan_Akumulasi` (rekapitulasi total 15 hari).
4. **Sanity Check & Validasi:**
   * Memastikan tidak ada *missing value* maupun tanggal duplikat pada seluruh 15 baris data.
   * Mencocokkan perhitungan rumus Excel/Google Sheets dengan perhitungan ulang di *notebook* (selisih `Rp0`).

---

## 5. Ringkasan Temuan Utama (EDA & Insights)

Berdasarkan analisis 15 hari transaksi aktual (1–15 Oktober 2026):

* **Total Penjualan:** 712 porsi (rata-rata **47,47 porsi/hari**).
* **Total Pendapatan Kotor:** Rp5.890.000 (rata-rata **Rp392.666,67/hari**).
* **Total COGS:** Rp3.857.400 (**65,49%** dari pendapatan kotor).
* **Total Laba Kotor:** Rp2.032.600 (margin kotor **34,51%**).
* **Total Biaya Operasional:** Rp963.500 (**16,36%** dari pendapatan kotor).
* **Total Laba Bersih:** Rp1.069.100 (rata-rata **Rp71.273,33/hari**; margin bersih **18,15%**).
* **Performa Tertinggi:** 4 Oktober 2026 (Minggu) dengan **65 porsi**, pendapatan Rp551.000, dan laba bersih Rp116.000 (margin bersih 21,05%).
* **Performa Terendah:** 7 Oktober 2026 (Rabu) dengan **30 porsi**, pendapatan Rp252.000, dan laba bersih Rp32.500 (margin bersih 12,90%).
* **Anomali Biaya:** Terjadi lonjakan rasio COGS pada **8 Oktober 2026 (69,21%)** dan **14 Oktober 2026 (67,85%)**, lebih tinggi dibandingkan hari lainnya yang stabil di kisaran 64,5%–65,7%.

---

## 6. Rekomendasi Bisnis & Keterbatasan Data

### Rekomendasi

1. **Pengawasan Rasio COGS:** Melakukan pengecekan khusus apabila rasio COGS harian melewati ambang batas 66% untuk mengantisipasi pemborosan atau kenaikan harga bahan baku.
2. **Target Volume Harian:** Menjaga volume penjualan minimal di kisaran rata-rata (\~47 porsi/hari) agar beban biaya operasional tetap tertutup dengan margin bersih yang sehat.
3. **Konsistensi Pencatatan Digital:** Meneruskan pencatatan transaksi harian melalui aplikasi web agar data historis terus terkumpul secara rapi.

### Keterbatasan

Data primer yang dianalisis baru mencakup rentang **15 hari**, sehingga belum mencukupi untuk mengidentifikasi pola musiman bulanan/tahunan maupun menyusun rekomendasi stok bahan baku jangka panjang secara pasti.

---

## 7. Panduan Penggunaan untuk Tim Lain

* **Tim Full-stack:** Gunakan file `Laporan_Keuangan_Soto_Sulthan_Oktober_2026 - Laporan_Harian.csv` sebagai acuan skema tabel basis data dan validasi perhitungan metrik pada *dashboard* aplikasi.
* **Tim Gen AI:** Gunakan struktur kolom dan pola distribusi data primer ini sebagai referensi *preprocessing* serta pemodelan.

---

## 8. Tautan Dokumentasi Terkait

* **Google Sheets (Laporan & Ringkasan):** `[Tempel tautan Google Sheets di sini]`
* **Notebook Analisis (EDA & Validasi):** `[Tempel tautan Google Colab / Jupyter Notebook di sini]`
* **Repositori Aplikasi Utama (Full-stack & Gen AI):** `[Tempel tautan repo utama di sini]`
