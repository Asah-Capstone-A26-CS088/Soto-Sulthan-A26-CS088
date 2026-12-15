# AI Otomatisasi Kesimpulan Laba Rugi - UMKM Soto Ayam Sulthan (Tim A26-CS088)

## 1. Permasalahan yang diselesaikan
Pemilik Warung Soto Ayam Sulthan (UMKM kuliner) mencatat laporan laba rugi harian secara manual dalam bentuk teks yang memuat penjualan, harga pokok, biaya operasional, dan laba bersih. Kesimpulan yang ada hanya per hari, sedangkan ringkasan periode dihitung manual dan rawan salah. Pada data mentah dari tim Data Science ditemukan ringkasan yang keliru, misalnya laba bersih tanggal 8 dan 14 Oktober 2026 serta total porsi 1-15 Oktober yang tertulis 702 padahal seharusnya 712. Akibatnya pemilik sulit melihat kondisi usahanya (untung atau rugi, naik atau turun, biaya terbesar) dan menentukan langkah berikutnya.

Solusi tim AI: (1) model machine learning memprediksi penjualan harian sebagai bantuan perencanaan, (2) fitur Generative AI (Gemini) menyusun kesimpulan dan rekomendasi keuangan yang mudah dipahami pemilik usaha, (3) keduanya dilayani lewat REST API (FastAPI) agar dapat dipakai oleh backend aplikasi Full-stack.

## 2. Data
- **Data:** berasal dari tim Data Science proyek ini, berupa hasil pembersihan laporan laba rugi harian Warung Soto Ayam Sulthan `dataset_gabungan_soto_sulthan.csv`, beserta Data Dictionary dan catatan preprocessing dari DS. Data digunakan untuk keperluan pengembangan proyek capstone ini.
- Tidak ada dataset publik atau data pribadi lain yang digunakan.

## 3. Preprocessing
Validasi skema dan aturan bisnis (Laba Kotor, Laba Bersih, Biaya Operasional), pengecekan missing value (0), duplikat (0), hari bolong (0), dan outlier IQR (8 hari; dilaporkan, tidak dihapus); fitur waktu, lag 1 dan 7 hari, rata-rata bergerak 7 dan 14 hari; split berdasarkan waktu (60 hari terakhir sebagai data uji).

## 4. Perbandingan model (metrik sama, data uji sama)
|                                     |   MAE_uji |   RMSE_uji |   MAPE_uji (%) |   R2_uji |
|:------------------------------------|----------:|-----------:|---------------:|---------:|
| Baseline: rata-rata data latih      |   39433.7 |    50717.8 |          10.5  |    -0    |
| Linear Regression                   |   40982.6 |    51998   |          10.84 |    -0.05 |
| Gradient Boosting                   |   41255.8 |    56540.3 |          11.12 |    -0.24 |
| Random Forest                       |   43240.2 |    57768.8 |          11.48 |    -0.3  |
| Baseline: rata-rata 7 hari terakhir |   44230.9 |    55841.1 |          11.94 |    -0.21 |

Model terpilih: **Linear Regression**.

Model **Linear Regression** dipilih karena memiliki RMSE data uji terendah (51.998) di antara ketiga model yang dibandingkan, dengan MAE 40.983, MAPE 10,84%, dan R2 -0,05. Sebagai pembanding, baseline rata-rata data latih memperoleh MAE 39.434. Selisih dengan baseline kecil dan nilai R2 mendekati nol, sehingga performa model masih terbatas; model dipilih berdasarkan hasil perbandingan pada eksperimen ini, bukan karena prediksinya sudah sangat akurat. Model yang terindikasi overfitting (error latih jauh lebih kecil dari error uji): Random Forest. Pada data sintetis yang polanya lemah ini wajar bila model tidak jauh melampaui baseline; performa sebenarnya baru dapat dinilai setelah tim DS mengirim data asli yang lebih panjang.

## 5. Fitur Generative AI
- API: Google Gemini (`google-genai`); model utama `gemini-3.5-flash-lite`, cadangan `gemini-3.5-flash` (dapat diganti lewat variabel `GEMINI_MODELS`).
- Prompt: peran analis keuangan UMKM kuliner; hanya memakai angka dari data; wajib menyebut jika data tidak tersedia; keluaran JSON tetap (kesimpulan, temuan utama, 3-5 rekomendasi, peringatan).
- Anti-halusinasi: setiap nominal Rupiah dan persentase pada hasil diperiksa otomatis terhadap data input; jika tidak cocok, format salah, respons kosong, atau API gagal (timeout, kuota), sistem memakai template tanpa AI sehingga aplikasi tidak crash.
- Hasil uji 5 skenario (normal, rugi, data sedikit, data tidak lengkap, rentang kosong). Dari 5 skenario, 4 dihasilkan oleh Gemini dan sisanya memakai template (angka hasil AI gagal diverifikasi, data kosong, atau API gagal):

| Skenario                       | Sumber                       | Angka valid   |   Jml rekomendasi | Ada peringatan   |
|:-------------------------------|:-----------------------------|:--------------|------------------:|:-----------------|
| 1. Normal (Juli 2026)          | gemini:gemini-3.5-flash-lite | True          |                 3 | False            |
| 2. Rugi (input buatan)         | gemini:gemini-3.5-flash-lite | True          |                 3 | True             |
| 3. Data sedikit (1-3 Okt 2026) | gemini:gemini-3.5-flash-lite | True          |                 3 | True             |
| 4. Data tidak lengkap          | gemini:gemini-3.5-flash-lite | True          |                 3 | True             |
| 5. Rentang kosong (Jan 2027)   | template                     | True          |                 3 | True             |

## 6. REST API (FastAPI)
`GET /health`, `POST /predict`, `POST /summary` (alias `POST /kesimpulan`). Dokumentasi lengkap, contoh request/response, dan variabel environment ada di `README_API.md`. Menjalankan: `pip install -r requirements.txt` lalu `uvicorn main:app --host 0.0.0.0 --port 8000`. API key diisi lewat environment variable `GEMINI_API_KEY`, tidak disimpan di repo.

## 7. Batasan
Data asli 365 hari; rincian biaya per kategori diestimasi dari Data Dictionary; prediksi jauh ke depan mendekati rata-rata; endpoint `/predict` hanya menerima tanggal setelah data terakhir model; kualitas keluaran AI bergantung pada model dan dapat berbeda antarpanggilan.

## 8. Sumber dan referensi
- Dataset: data tim Data Science, Data Dictionary dan catatan preprocessing DS
- Library dan versi: fastapi 0.165.0, uvicorn 0.55.0, pydantic 2.14.4, pandas 2.2.3, numpy 2.4.6, scikit-learn 1.6.1, joblib 1.6.0, google-genai 2.34.0
- Dokumentasi: scikit-learn (https://scikit-learn.org), FastAPI (https://fastapi.tiangolo.com)
- API: Google Gemini API (https://ai.google.dev)
