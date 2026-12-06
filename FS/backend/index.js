require('dotenv').config(); // WAJIB PALING ATAS AGAR .ENV TERBACA

const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const { GoogleGenerativeAI } = require('@google/generative-ai');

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

// 2. Tambah Data Penjualan (POST)
app.post('/api/penjualan', async (req, res) => {
    const { tanggal, total_pendapatan, catatan } = req.body;
    const { data, error } = await supabase
        .from('penjualan')
        .insert([{ tanggal, total_pendapatan, catatan }])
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

// 5. Endpoint Kesimpulan AI (GET)
app.get('/api/ai-kesimpulan', async (req, res) => {
    try {
        // Ambil data ringkasan dari Supabase
        const { data, error } = await supabase.from('v_ringkasan_bulanan').select('*');
        if (error) throw error;

        // Siapkan model Gemini
      const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

        // Buat Prompt (bisa diganti nanti oleh tim AI)
        const prompt = `Kamu adalah konsultan keuangan UMKM. Berikan kesimpulan singkat, saran, dan analisis dari data keuangan berikut: ${JSON.stringify(data)}. Gunakan bahasa yang mudah dimengerti pemilik warung.`;

        // Minta Gemini membuat kesimpulan
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Kirim hasil ke Front-End
        res.status(200).json({ 
            message: "Kesimpulan AI berhasil dibuat",
            kesimpulan: text 
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Jalankan Server
app.listen(process.env.PORT, () => {
    console.log(`Server berjalan di http://localhost:${process.env.PORT}`);
});