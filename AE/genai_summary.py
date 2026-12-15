# genai_summary.py - fitur GenAI: kesimpulan dan rekomendasi keuangan Toko Soto Sulthan
import json
import os
import re

# model utama lalu cadangan (bisa diganti lewat environment variable GEMINI_MODELS, dipisah koma)
MODEL_GEMINI = [m.strip() for m in os.getenv("GEMINI_MODELS", "gemini-3.5-flash-lite,gemini-3.5-flash").split(",") if m.strip()]
TIMEOUT_DETIK = int(os.getenv("GEMINI_TIMEOUT", "30"))


def rp(x):
    return "Rp" + f"{abs(int(round(float(x)))):,}".replace(",", ".")


def pct(x):
    return f"{abs(float(x)):.1f}".replace(".", ",") + "%"


def _num(d, k):
    v = d.get(k)
    return float(v) if v is not None else 0.0


def _kosong(d):
    return _num(d, "pendapatan") == 0 and _num(d, "hpp") == 0 and _num(d, "biaya_operasional") == 0


def _peringatan_data(d):
    p = []
    if d.get("perubahan_pendapatan_persen") is None or d.get("perubahan_laba_bersih_persen") is None:
        p.append("Data periode sebelumnya tidak tersedia, sehingga perbandingan tidak dapat dibuat.")
    if not d.get("biaya_terbesar"):
        p.append("Rincian biaya per kategori tidak tersedia.")
    return p


def _rekomendasi(d):
    pend, hpp, ln = _num(d, "pendapatan"), _num(d, "hpp"), _num(d, "laba_bersih")
    dp, dl = d.get("perubahan_pendapatan_persen"), d.get("perubahan_laba_bersih_persen")
    r = []
    if ln < 0:
        r.append("Tinjau kembali harga jual, ukuran porsi, dan biaya terbesar karena usaha sedang merugi.")
    elif dl is not None and dl < 0:
        r.append("Laba bersih turun dibanding periode sebelumnya; periksa kenaikan harga bahan baku dan biaya operasional.")
    if dp is not None and dp < 0:
        r.append("Pendapatan menurun; coba promosi sederhana seperti paket hemat pada hari sepi.")
    if pend > 0 and hpp / pend > 0.7:   # HPP normal toko ini sekitar 65% (soto Rp5.200 dari Rp8.000)
        r.append("Biaya bahan baku (HPP) tergolong tinggi; bandingkan harga beberapa pemasok, terutama ayam, dan jaga takaran per porsi.")
    if d.get("biaya_terbesar"):
        r.append(f"Pantau terus biaya {d['biaya_terbesar'][0]['kategori']} karena merupakan pengeluaran operasional terbesar.")
    umum = ["Catat penjualan dan pengeluaran setiap hari agar laporan selalu akurat.",
            "Sisihkan sebagian laba sebagai dana cadangan untuk kenaikan harga bahan baku.",
            "Jaga kualitas rasa dan takaran agar pelanggan tetap kembali."]
    for u in umum:
        if len(r) >= 3:
            break
        r.append(u)
    return r[:5]


def template_ringkasan(d):
    # ringkasan berbasis aturan tanpa AI (cadangan saat API gagal / data kosong)
    bulan = d.get("bulan", "periode ini")
    if _kosong(d):
        return {"kesimpulan": f"Tidak ada data keuangan pada {bulan}, sehingga kesimpulan tidak dapat dibuat.",
                "temuan_utama": ["Tidak ada pendapatan, HPP, maupun biaya operasional yang tercatat."],
                "rekomendasi": ["Pastikan pencatatan transaksi pada rentang tanggal ini sudah diisi.",
                                "Periksa kembali rentang tanggal yang dipilih.",
                                "Coba pilih periode lain yang sudah memiliki data."],
                "peringatan": "Data pada rentang tanggal ini kosong.", "sumber": "template"}
    pend, hpp, lk = _num(d, "pendapatan"), _num(d, "hpp"), _num(d, "laba_kotor")
    bo, ln = _num(d, "biaya_operasional"), _num(d, "laba_bersih")
    kondisi = "menguntungkan" if ln > 0 else ("merugi" if ln < 0 else "impas")
    kal = (f"Pada {bulan}, Toko Soto Sulthan memperoleh pendapatan {rp(pend)} dengan HPP {rp(hpp)}, sehingga laba kotor {rp(lk)}. "
           f"Setelah dikurangi biaya operasional {rp(bo)}, toko {'memperoleh laba bersih' if ln >= 0 else 'mengalami rugi bersih'} {rp(ln)}.")
    temuan = [f"Pendapatan {rp(pend)} dengan HPP {rp(hpp)} (laba kotor {rp(lk)}).",
              f"Biaya operasional {rp(bo)}; {'laba bersih' if ln >= 0 else 'rugi bersih'} {rp(ln)}."]
    dp, dl = d.get("perubahan_pendapatan_persen"), d.get("perubahan_laba_bersih_persen")
    if dp is not None and dl is not None:
        kal += (f" Dibandingkan periode sebelumnya, pendapatan {'naik' if dp >= 0 else 'turun'} {pct(dp)} "
                f"dan laba bersih {'naik' if dl >= 0 else 'turun'} {pct(dl)}.")
        temuan.append(f"Pendapatan {'naik' if dp >= 0 else 'turun'} {pct(dp)} dan laba bersih {'naik' if dl >= 0 else 'turun'} {pct(dl)} dibanding periode sebelumnya.")
    if d.get("biaya_terbesar"):
        t = d["biaya_terbesar"][0]
        kal += f" Pengeluaran operasional terbesar berasal dari {t['kategori']} ({rp(t['nominal'])})."
        temuan.append(f"Pengeluaran operasional terbesar: {t['kategori']} ({rp(t['nominal'])}).")
    kal += f" Secara keseluruhan, kondisi usaha {kondisi}."
    return {"kesimpulan": kal, "temuan_utama": temuan, "rekomendasi": _rekomendasi(d),
            "peringatan": " ".join(_peringatan_data(d)), "sumber": "template"}


def bangun_prompt(d):
    ln = _num(d, "laba_bersih")
    kondisi = "untung" if ln > 0 else ("rugi" if ln < 0 else "impas")
    dp, dl = d.get("perubahan_pendapatan_persen"), d.get("perubahan_laba_bersih_persen")
    if dp is not None and dl is not None:
        ubah = (f"- Perubahan pendapatan dibanding periode sebelumnya: {'naik' if dp >= 0 else 'turun'} {pct(dp)}\n"
                f"- Perubahan laba bersih dibanding periode sebelumnya: {'naik' if dl >= 0 else 'turun'} {pct(dl)}")
    else:
        ubah = "- Perbandingan dengan periode sebelumnya: tidak tersedia"
    biaya = d.get("biaya_terbesar") or []
    if biaya:
        bt = "; ".join(f"{b['kategori']} {rp(b['nominal'])}" for b in biaya)
    else:
        bt = "tidak tersedia"
    return "\n".join([
        "Kamu adalah analis keuangan UMKM kuliner untuk Toko Soto Sulthan, warung yang hanya menjual soto ayam.",
        "Tugas: buat kesimpulan dan rekomendasi keuangan dari DATA di bawah untuk pemilik warung.",
        "",
        "ATURAN KETAT:",
        "1. Gunakan HANYA angka yang ada di DATA. Salin angka persis seperti tertulis (contoh: Rp12.050.000 atau 2,8%). Jangan menghitung angka baru, jangan membulatkan, jangan menulis persentase lain.",
        "2. Jangan mengarang informasi (penyebab, menu, pelanggan, stok, harga) yang tidak ada di DATA.",
        "3. Jika suatu data tidak tersedia, sebutkan itu pada bagian peringatan.",
        "4. Gunakan bahasa Indonesia sederhana yang mudah dipahami pemilik warung.",
        "5. Keluarkan HANYA JSON valid tanpa teks lain, dengan kunci persis:",
        '{"kesimpulan": "satu paragraf", "temuan_utama": ["2 sampai 4 poin"], "rekomendasi": ["3 sampai 5 poin"], "peringatan": "kosongkan jika tidak ada"}',
        "",
        "DATA:",
        f"- Periode: {d.get('bulan', 'tidak disebutkan')}",
        f"- Pendapatan: {rp(_num(d, 'pendapatan'))}",
        f"- HPP: {rp(_num(d, 'hpp'))}",
        f"- Laba kotor: {rp(_num(d, 'laba_kotor'))}",
        f"- Biaya operasional: {rp(_num(d, 'biaya_operasional'))}",
        f"- Laba bersih: {rp(ln)} (kondisi: {kondisi})",
        ubah,
        f"- Pengeluaran operasional terbesar: {bt}",
    ])


def _angka_diizinkan(d):
    rup = set()
    for k in ("pendapatan", "hpp", "laba_kotor", "biaya_operasional", "laba_bersih"):
        if d.get(k) is not None:
            rup.add(int(abs(round(float(d[k])))))
    for b in d.get("biaya_terbesar") or []:
        rup.add(int(abs(round(float(b["nominal"])))))
    pers = [abs(float(d[k])) for k in ("perubahan_pendapatan_persen", "perubahan_laba_bersih_persen") if d.get(k) is not None]
    return rup, pers


RP_RE = re.compile(r"Rp\s?(\d[\d.]*)")
PCT_RE = re.compile(r"(\d+(?:[.,]\d+)?)\s?%")


def angka_valid(teks, d):
    # True jika semua nominal Rupiah dan persentase di teks berasal dari data input
    rup, pers = _angka_diizinkan(d)
    for m in RP_RE.finditer(teks):
        n = int(m.group(1).rstrip(".").replace(".", "") or 0)
        if n not in rup:
            return False
    for m in PCT_RE.finditer(teks):
        v = float(m.group(1).replace(",", "."))
        if not any(abs(v - p) < 0.06 for p in pers):
            return False
    return True


def _ekstrak_json(teks):
    t = re.sub(r"^```(?:json)?\s*|\s*```$", "", teks.strip(), flags=re.S)
    try:
        return json.loads(t)
    except Exception:
        m = re.search(r"\{.*\}", t, flags=re.S)
        return json.loads(m.group(0)) if m else None


def _struktur_valid(h):
    if not isinstance(h, dict):
        return False
    if not isinstance(h.get("kesimpulan"), str) or not h["kesimpulan"].strip():
        return False
    for k, lo, hi in (("temuan_utama", 1, 6), ("rekomendasi", 3, 5)):
        v = h.get(k)
        if not isinstance(v, list) or not (lo <= len(v) <= hi) or not all(isinstance(x, str) and x.strip() for x in v):
            return False
    return isinstance(h.get("peringatan", ""), str)


def panggil_gemini(prompt, model, api_key=None, timeout=None):
    from google import genai
    from google.genai import types
    key = api_key or os.getenv("GEMINI_API_KEY")
    if not key:
        raise RuntimeError("GEMINI_API_KEY belum diisi")
    client = genai.Client(api_key=key, http_options=types.HttpOptions(timeout=(timeout or TIMEOUT_DETIK) * 1000))
    resp = client.models.generate_content(
        model=model, contents=prompt,
        config=types.GenerateContentConfig(temperature=0.2, response_mime_type="application/json"))
    return resp.text or ""


def generate_summary(d, panggil=None, models=None):
    # d: dict ringkasan keuangan. Mengembalikan dict: kesimpulan, temuan_utama, rekomendasi, peringatan, sumber
    panggil = panggil or panggil_gemini
    models = models or MODEL_GEMINI
    if _kosong(d):
        return template_ringkasan(d)
    prompt = bangun_prompt(d)
    for m in models:
        try:
            teks = panggil(prompt, m)
            if not teks or not teks.strip():
                raise ValueError("respons kosong")
            h = _ekstrak_json(teks)
            if not _struktur_valid(h):
                raise ValueError("format JSON tidak sesuai")
            semua = " ".join([h["kesimpulan"], *h["temuan_utama"], *h["rekomendasi"], h.get("peringatan", "")])
            if not angka_valid(semua, d):
                raise ValueError("ada angka yang tidak ada di data input")
            hasil = {"kesimpulan": h["kesimpulan"].strip(), "temuan_utama": h["temuan_utama"],
                     "rekomendasi": h["rekomendasi"], "peringatan": (h.get("peringatan") or "").strip(),
                     "sumber": f"gemini:{m}"}
            if not hasil["peringatan"]:
                hasil["peringatan"] = " ".join(_peringatan_data(d))
            return hasil
        except Exception as e:
            print(f"[genai] {m} gagal: {e!r}")
    return template_ringkasan(d)
