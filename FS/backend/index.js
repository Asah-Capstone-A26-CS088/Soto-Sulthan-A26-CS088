require('dotenv').config(); // WAJIB PALING ATAS AGAR .ENV TERBACA

const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());

// Koneksi ke Supabase
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// Koneksi ke Google Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// 1. Tes Koneksi
app.get('/', (req, res) => {
    res.send('Backend Soto Sulthan Berjalan!');
});

// 2. Tambah Data Penjualan (POST) - Otomatis Hitung Laba
app.post('/api/penjualan', async (req, res) => {
    const { tanggal, porsi_soto, pendapatan_kotor, cogs, biaya_operasional } = req.body;

    const laba_kotor = Number(pendapatan_kotor) - Number(cogs);
    const laba_bersih = laba_kotor - Number(biaya_operasional);

    const { data, error } = await supabase
        .from('penjualan')
        .insert([{
            tanggal,
            porsi_soto,
            pendapatan_kotor,
            cogs,
            laba_kotor: laba_kotor,
            biaya_operasional,
            laba_bersih: laba_bersih
        }])
        .select();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ message: "Penjualan berhasil disimpan", data: data });
});

// 3. Tambah Biaya Operasional (POST)
app.post('/api/operasional', async (req, res) => {
    const { tanggal, nama_biaya, nominal, catatan } = req.body;

    const { data, error } = await supabase
        .from('biaya_operasional')
        .insert([{ tanggal, nama_biaya, nominal, catatan }])
        .select();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ message: "Biaya operasional berhasil disimpan", data: data });
});

// 4. Ambil Ringkasan (GET)
app.get('/api/ringkasan', async (req, res) => {
    const { data, error } = await supabase.from('v_ringkasan_bulanan').select('*');

    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json({ data: data });
});

// 5. Endpoint Kesimpulan AI (GET) - Google Gemini
app.get('/api/ai-kesimpulan', async (req, res) => {
    try {
        const { data, error } = await supabase.from('v_ringkasan_bulanan').select('*');
        if (error) throw error;

        const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

        const prompt = `Kamu adalah konsultan keuangan UMKM. Berikan kesimpulan singkat, saran, dan analisis dari data keuangan berikut: ${JSON.stringify(data)}. Gunakan bahasa yang mudah dimengerti pemilik warung.`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        res.status(200).json({
            message: "Kesimpulan AI berhasil dibuat",
            kesimpulan: text
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 6. Endpoint Kesimpulan via FastAPI Vercel (/summary)
app.post('/api/prediksi-ml', async (req, res) => {
    try {
        const { data } = await supabase.from('v_ringkasan_bulanan').select('*');
        const ringkasan = data && data.length > 0 ? data[0] : null;

        const dataUntukAI = {
            bulan: ringkasan ? ringkasan.bulan : "Oktober 2026",
            pendapatan: ringkasan ? Number(ringkasan.total_pemasukan) : 5440000,
            hpp: ringkasan ? Number(ringkasan.total_cogs) : 3489800,
            laba_kotor: ringkasan ? Number(ringkasan.total_laba_kotor) : 1950200,
            biaya_operasional: ringkasan ? Number(ringkasan.total_biaya_operasional) : 976500,
            laba_bersih: ringkasan ? Number(ringkasan.total_laba_bersih) : 973700,
            perubahan_pendapatan_persen: 5.2,
            perubahan_laba_bersih_persen: 3.1,
            biaya_terbesar: [
                { kategori: "Belanja Ayam", nominal: 500000 },
                { kategori: "Bumbu", nominal: 300000 }
            ]
        };

        const response = await axios.post('https://sotosulthan.vercel.app/summary', dataUntukAI);

        res.status(200).json({
            message: "Berhasil mendapatkan hasil dari API Python Vercel",
            hasil_dari_python: response.data
        });

    } catch (error) {
        res.status(500).json({
            error: "Gagal terhubung ke API Python Vercel",
            detail: error.response ? error.response.data : error.message
        });
    }
});

// 7. Endpoint Prediksi ML via FastAPI Vercel (/predict)
app.post('/api/predict-ml', async (req, res) => {
    try {
        const { tanggal_mulai, tanggal_akhir } = req.body;

        const response = await axios.post('https://sotosulthan.vercel.app/predict', {
            tanggal_mulai: tanggal_mulai || "2026-10-16",
            tanggal_akhir: tanggal_akhir || "2026-10-20"
        });

        res.status(200).json({
            message: "Berhasil mendapatkan prediksi dari API Python Vercel",
            hasil_prediksi: response.data
        });

    } catch (error) {
        res.status(500).json({
            error: "Gagal terhubung ke endpoint /predict Vercel",
            detail: error.response ? error.response.data : error.message
        });
    }
});

// 8. Ambil Data Inventaris (GET)
app.get('/api/inventaris', async (req, res) => {
    const { data, error } = await supabase.from('inventaris').select('*');
    if (error) return res.status(400).json({ error: error.message });
    res.status(200).json({ data: data });
});

// 9. Tambah Bahan Inventaris (POST)
app.post('/api/inventaris', async (req, res) => {
    const { nama_bahan, satuan, stok_saat_ini, stok_minimum, harga_satuan } = req.body;

    const { data, error } = await supabase
        .from('inventaris')
        .insert([{ nama_bahan, satuan, stok_saat_ini, stok_minimum, harga_satuan }])
        .select();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ message: "Bahan inventaris berhasil ditambahkan", data: data });
});

// 10. Catat Pembelian Bahan Baku (POST)
app.post('/api/pembelian-bahan', async (req, res) => {
    const { tanggal, inventaris_id, jumlah_beli, total_biaya, catatan } = req.body;

    const { data, error } = await supabase
        .from('pembelian_bahan')
        .insert([{ tanggal, inventaris_id, jumlah_beli, total_biaya, catatan }])
        .select();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ message: "Pembelian bahan berhasil dicatat", data: data });
});

// Jalankan Server
app.listen(process.env.PORT, () => {
    console.log(`Server berjalan di http://localhost:${process.env.PORT}`);
});