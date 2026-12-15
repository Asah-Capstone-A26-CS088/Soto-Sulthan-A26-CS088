import json
import os
from datetime import date
from typing import List, Optional

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from genai_summary import generate_summary

app = FastAPI(title="API AI Toko Soto Sulthan", version="1.0")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("ALLOWED_ORIGINS", "*").split(","),
                   allow_methods=["*"], allow_headers=["*"])

MODEL = joblib.load("models/model.joblib")
META = json.load(open("models/meta.json"))
FITUR = META["fitur"]
RIWAYAT = pd.read_csv("models/riwayat_terakhir.csv", index_col=0, parse_dates=True)[META["target"]]
_CACHE = {}


class PrediksiRentangIn(BaseModel):
    tanggal_mulai: date
    tanggal_akhir: date


class BiayaItem(BaseModel):
    kategori: str
    nominal: float


class KesimpulanIn(BaseModel):
    bulan: str
    pendapatan: float
    hpp: float
    laba_kotor: float
    biaya_operasional: float
    laba_bersih: float
    perubahan_pendapatan_persen: Optional[float] = None
    perubahan_laba_bersih_persen: Optional[float] = None
    biaya_terbesar: List[BiayaItem] = []


def prediksi_rentang(model, riwayat, tanggal_mulai, tanggal_akhir):
    seri, hasil = riwayat.copy(), {}
    for t in pd.date_range(seri.index.max() + pd.Timedelta(days=1), pd.Timestamp(tanggal_akhir), freq="D"):
        fitur = pd.DataFrame([{
            "hari_minggu": t.dayofweek, "bulan": t.month, "tanggal_hari": t.day,
            "akhir_pekan": int(t.dayofweek >= 5), "lag_1": seri.iloc[-1], "lag_7": seri.iloc[-7],
            "ma_7": seri.iloc[-7:].mean(), "ma_14": seri.iloc[-14:].mean(),
        }])[FITUR]
        nilai = float(model.predict(fitur)[0])
        seri.loc[t] = nilai
        hasil[t] = nilai
    out = pd.Series(hasil, name="prediksi")
    return out[out.index >= pd.Timestamp(tanggal_mulai)]


@app.get("/health")
def health():
    return {"status": "ok", "model": META["model"], "tanggal_data_terakhir": META["tanggal_data_terakhir"]}


@app.post("/predict")
def predict(d: PrediksiRentangIn):
    terakhir = RIWAYAT.index.max().date()
    if d.tanggal_akhir < d.tanggal_mulai:
        raise HTTPException(status_code=400, detail="tanggal_akhir tidak boleh sebelum tanggal_mulai")
    if d.tanggal_mulai <= terakhir:
        raise HTTPException(status_code=400, detail=f"tanggal_mulai harus setelah data terakhir model ({terakhir})")
    if (d.tanggal_akhir - d.tanggal_mulai).days > 90:
        raise HTTPException(status_code=400, detail="rentang maksimal 90 hari")
    hasil = prediksi_rentang(MODEL, RIWAYAT, d.tanggal_mulai, d.tanggal_akhir)
    return {"prediksi": [{"tanggal": t.date().isoformat(), "prediksi_penjualan": round(v)} for t, v in hasil.items()]}


@app.post("/summary")
@app.post("/kesimpulan")  # alias kompatibilitas untuk kode lama
def kesimpulan(d: KesimpulanIn):
    payload = d.model_dump()
    kunci = json.dumps(payload, sort_keys=True)
    if kunci in _CACHE:
        return {**_CACHE[kunci], "cache": True}
    hasil = generate_summary(payload)
    if hasil["sumber"].startswith("gemini"):      # hanya hasil AI yang di-cache; template dicoba AI lagi di permintaan berikutnya
        if len(_CACHE) > 200:
            _CACHE.clear()
        _CACHE[kunci] = hasil
    return {**hasil, "cache": False}
