function iso(tanggal) {
  return tanggal.toISOString().slice(0, 10)
}

export function geserHari(nilai, jumlah) {
  const waktu = new Date(nilai)
  waktu.setUTCDate(waktu.getUTCDate() + jumlah)
  return iso(waktu)
}

export function geserBulan(nilai, jumlah) {
  const waktu = new Date(nilai)
  const hari = waktu.getUTCDate()
  waktu.setUTCMonth(waktu.getUTCMonth() + jumlah + 1, 0)
  waktu.setUTCDate(Math.min(hari, waktu.getUTCDate()))
  return iso(waktu)
}

export function hariDalamBulan(nilai) {
  const awal = new Date(nilai)
  awal.setUTCDate(1)
  const kosong = (awal.getUTCDay() + 6) % 7
  const akhir = new Date(awal)
  akhir.setUTCMonth(akhir.getUTCMonth() + 1, 0)
  const hari = Array(kosong).fill(null)
  for (let nomor = 1; nomor <= akhir.getUTCDate(); nomor++) {
    awal.setUTCDate(nomor)
    hari.push(iso(awal))
  }
  return hari
}
