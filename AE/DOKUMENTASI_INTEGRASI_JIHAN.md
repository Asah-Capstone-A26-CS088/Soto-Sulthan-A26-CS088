# Dokumen Integrasi AI - Soto Sulthan
## 1. Target prediksi ML
Model memprediksi `total_penjualan` harian. Satuan nilai adalah Rupiah (Rp), mengikuti satuan kolom target pada dataset. Prediksi merupakan estimasi penjualan satu hari untuk setiap tanggal yang diminta, bukan prediksi laba bersih.

## 2. Format output prediksi
Endpoint `POST /predict` menerima:
```json
{
  "tanggal_mulai": "2026-10-16",
  "tanggal_akhir": "2026-10-22"
}
```
Contoh response:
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

## 3. Struktur repository AI
```text
AI/
├── main.py
├── genai_summary.py
├── requirements.txt
├── Procfile
├── Dockerfile
├── .python-version
├── .gitignore
├── .env.example
├── README.md
├── README_API.md
├── DOKUMENTASI_INTEGRASI_JIHAN.md
├── contoh_request_predict.json
├── contoh_response_predict.json
├── contoh_request_summary.json
├── contoh_response_summary.json
└── models/
    ├── model.joblib
    ├── meta.json
    ├── riwayat_terakhir.csv
    └── tabel_perbandingan.csv
```

## 4. Kontrak REST API
- `GET /health`: status API dan informasi model.
- `POST /predict`: prediksi penjualan harian berdasarkan `tanggal_mulai` dan `tanggal_akhir`.
- `POST /summary`: kesimpulan dan rekomendasi keuangan berbasis data yang dikirim.
- `POST /kesimpulan`: alias kompatibilitas untuk `/summary`.

Batasan `/predict`: tanggal mulai harus setelah tanggal data terakhir model (2026-10-15) dan rentang maksimal 90 hari.

## 5. Deployment
Status: **BELUM DIKONFIRMASI**.
Platform hosting API: **perlu disepakati dengan tim Full-stack**.
URL production: **diisi setelah deployment berhasil**.
Perintah start: `uvicorn main:app --host 0.0.0.0 --port $PORT` (Python 3.12).

## 6. Review silang
Status: **PERLU DIISI SETELAH REVIEW**.
- Reviewer dari tim Full-stack: ____________________
- Tanggal review: ____________________
- Hasil review prompt dan output GenAI: ____________________
- Hasil review endpoint dan response API: ____________________
- Perbaikan yang disepakati: ____________________

## 7. Catatan model
Model ML menggunakan target penjualan harian. Kinerja model dan keterbatasan data dijelaskan di `README.md` dan `README_API.md`. Data sintetis digunakan untuk pengembangan karena data transaksi asli yang tersedia masih terbatas.

## 8. Catatan untuk Full-stack
- **Timeout:** panggilan Gemini dapat memakan hingga 30 detik per model; atur timeout klien backend minimal 70-90 detik, atau turunkan `GEMINI_TIMEOUT`.
- **Cara memanggil `/summary`:** backend menghitung ringkasan dari databasenya lalu mengirim JSON seperti `contoh_request_summary.json`. Jika perbandingan periode sebelumnya atau rincian biaya tidak ada, kirim `null` dan `[]`; keterbatasan itu akan muncul di field `peringatan`.
- **Field `sumber`:** `gemini:<model>` jika hasil AI lolos pemeriksaan angka, atau `template` jika memakai cadangan. Keduanya valid untuk ditampilkan.
- **`/predict`:** hanya menerima tanggal setelah 2026-10-15; mohon konfirmasi apakah fitur prediksi ditampilkan di website.
- **Environment variable di server:** `GEMINI_API_KEY` (wajib untuk hasil AI), `GEMINI_MODELS`, `GEMINI_TIMEOUT`, `ALLOWED_ORIGINS`.
