# API AI Toko Soto Sulthan - panduan untuk Full-stack

## Menjalankan
```
pip install -r requirements.txt
export GEMINI_API_KEY=...      # isi di environment server, JANGAN di repo/kode
uvicorn main:app --host 0.0.0.0 --port 8000
```
Dokumentasi interaktif otomatis: `/docs`. Folder harus berisi: `main.py`, `genai_summary.py`, dan folder `models/`.
Untuk hosting (Render/Railway/Cloud Run) perintah start: `uvicorn main:app --host 0.0.0.0 --port $PORT`.

## Environment variable
| Nama | Fungsi |
|---|---|
| GEMINI_API_KEY | API key Gemini (wajib untuk hasil AI; tanpa ini API tetap menjawab dengan template) |
| GEMINI_MODELS | Model utama lalu cadangan, dipisah koma |
| GEMINI_TIMEOUT | Batas waktu panggilan AI (detik) |
| ALLOWED_ORIGINS | Daftar origin frontend untuk CORS, dipisah koma (default `*`, batasi saat produksi) |

## Endpoint
### GET /health
Cek API hidup dan model yang dipakai.

### POST /predict - prediksi penjualan harian per rentang tanggal
Request:
```json
{
  "tanggal_mulai": "2026-10-16",
  "tanggal_akhir": "2026-10-22"
}
```
Response (contoh):
```json
{
  "prediksi": [
    {
      "tanggal": "2026-10-16",
      "prediksi_penjualan": 385155
    },
    {
      "tanggal": "2026-10-17",
      "prediksi_penjualan": 384945
    },
    {
      "tanggal": "2026-10-18",
      "prediksi_penjualan": 392046
    },
    {
      "tanggal": "2026-10-19",
      "prediksi_penjualan": 385120
    },
    {
      "tanggal": "2026-10-20",
      "prediksi_penjualan": 387160
    },
    {
      "tanggal": "2026-10-21",
      "prediksi_penjualan": 391612
    },
    {
      "tanggal": "2026-10-22",
      "prediksi_penjualan": 392955
    }
  ]
}
```
Aturan: `tanggal_mulai` harus SETELAH data terakhir model (2026-10-15), maksimal rentang 90 hari. Pelanggaran -> HTTP 400 dengan field `detail`. Semakin jauh dari data terakhir, prediksi semakin mendekati rata-rata.

### POST /summary - kesimpulan dan rekomendasi keuangan
Request (contoh):
```json
{
  "bulan": "Oktober 2026",
  "pendapatan": 5890000.0,
  "hpp": 3857400.0,
  "laba_kotor": 2032600.0,
  "biaya_operasional": 963500.0,
  "laba_bersih": 1069100.0,
  "perubahan_pendapatan_persen": -48.9,
  "perubahan_laba_bersih_persen": -49.0,
  "biaya_terbesar": [
    {
      "kategori": "Kantong Plastik",
      "nominal": 356000.0
    },
    {
      "kategori": "Gaji Karyawan",
      "nominal": 300000.0
    }
  ]
}
```
Field `perubahan_pendapatan_persen`, `perubahan_laba_bersih_persen` boleh `null`; `biaya_terbesar` boleh `[]` (akan muncul di `peringatan`).
Response (contoh):
```json
{
  "kesimpulan": "Berdasarkan data keuangan Toko Soto Sulthan untuk Periode Oktober 2026, warung mencatatkan Pendapatan sebesar Rp5.890.000 dengan HPP Rp3.857.400, menghasilkan Laba kotor Rp2.032.600. Setelah dikurangi Biaya operasional sebesar Rp963.500, warung memperoleh Laba bersih Rp1.069.100 (kondisi: untung). Namun, terdapat penurunan kinerja jika dibandingkan dengan periode sebelumnya, di mana Pendapatan turun 48,9% dan Laba bersih turun 49,0%.",
  "temuan_utama": [
    "Pendapatan periode Oktober 2026 tercatat sebesar Rp5.890.000 dengan HPP Rp3.857.400 dan Laba kotor Rp2.032.600.",
    "Biaya operasional tercatat sebesar Rp963.500, dengan pengeluaran operasional terbesar pada Kantong Plastik Rp356.000 dan Gaji Karyawan Rp300.000.",
    "Perubahan pendapatan dibanding periode sebelumnya mengalami penurunan sebesar 48,9%.",
    "Perubahan laba bersih dibanding periode sebelumnya mengalami penurunan sebesar 49,0%."
  ],
  "rekomendasi": [
    "Evaluasi penyebab penurunan pendapatan yang turun 48,9% dibanding periode sebelumnya.",
    "Perhatikan kembali pengeluaran operasional terbesar yaitu Kantong Plastik Rp356.000 dan Gaji Karyawan Rp300.000.",
    "Pertahankan pencapaian Laba bersih sebesar Rp1.069.100 (kondisi: untung) di tengah penurunan laba bersih yang turun 49,0% dibanding periode sebelumnya."
  ],
  "peringatan": "",
  "sumber": "gemini:gemini-3.5-flash-lite",
  "cache": false
}
```
Field: `kesimpulan` (1 paragraf), `temuan_utama`, `rekomendasi` (3-5), `peringatan`, `sumber` (`gemini:<model>` atau `template`), `cache`.
Jika Gemini gagal (timeout, kuota, format salah, atau ada angka yang tidak ada di data), API otomatis memakai model cadangan lalu template, sehingga website tetap menampilkan hasil dan tidak crash.

Alias kompatibilitas: `POST /kesimpulan` menerima request dan menghasilkan response yang sama dengan `/summary`.

## Catatan penting
- Rincian `biaya_terbesar` pada contoh diestimasi dari Data Dictionary DS, bukan data per kategori.

## Uji cepat dengan curl (ganti URL dengan alamat API yang sudah di-deploy)
```
curl URL/health
curl -X POST URL/summary -H "Content-Type: application/json" -d @contoh_request_summary.json
curl -X POST URL/predict -H "Content-Type: application/json" -d @contoh_request_predict.json
```

## Berkas deploy
- `Procfile`: perintah start untuk Railway/Render/Heroku
- `.python-version`: Python 3.12
- `Dockerfile`: opsional, untuk Docker atau Cloud Run
- Variabel environment di server: `GEMINI_API_KEY` (wajib), `GEMINI_MODELS`, `GEMINI_TIMEOUT`, `ALLOWED_ORIGINS`
