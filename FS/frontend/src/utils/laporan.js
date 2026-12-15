import { hitungAnalisis, pilihRingkasan, periodeSesuai } from './analisis.js'
import { petakanRingkasan } from './ringkasanMapper.js'
import { dalamRentang, validasiTanggal } from './validasi.js'

export const kolomAngka = ['Omzet', 'Bahan baku', 'Laba kotor', 'Operasional', 'Laba bersih']
export function nilaiBaris(r) {
  return [r.omzet, r.hpp, r.kotor, r.biaya, r.laba]
}

export function laporanPeriode(respons, rentang) {
  // View bulanan juga bisa memuat tanggal dari transaksi pertama.
  // Gunakan tanggal sebagai kunci hanya untuk sumber yang jelas harian.
  const harian = respons?.granularitas === 'harian'
  if (!Array.isArray(respons?.data)) throw new Error('Data laporan tidak dapat dibaca.')
  const kelompok = new Map()
  for (const item of harian ? respons.data : pilihRingkasan(respons, rentang)) {
    const periode = harian ? item.tanggal : petakanRingkasan(item).periode
    if (harian) {
      if (validasiTanggal(periode) !== true) throw new Error('Tanggal laporan tidak valid.')
      if (!dalamRentang(periode, rentang)) continue
    }
    if (!kelompok.has(periode)) kelompok.set(periode, [])
    kelompok.get(periode).push(item)
  }
  const baris = [...kelompok.keys()]
    .sort()
    .map(periode => ({ periode, ...hitungAnalisis(kelompok.get(periode)) }))
  return { harian, baris, angka: hitungAnalisis(baris), sesuai: periodeSesuai(respons, rentang) }
}

export function csvLaporan({ baris, harian }) {
  return [
    [harian ? 'Tanggal' : 'Bulan', ...kolomAngka],
    ...[...baris].reverse().map(r => [r.periode, ...nilaiBaris(r)]),
  ]
    .map(row => row.join(';'))
    .join('\r\n')
}
