import { tanggalHariIni } from './format.js'

export function rupiahKeAngka(nilai) {
  const teks = String(nilai ?? '')
  if (!/^\d+$|^\d{1,3}(\.\d{3})+$/.test(teks)) return NaN
  return Number(teks.replaceAll('.', ''))
}

export function validasiNominal(nilai) {
  if (!String(nilai ?? '').trim()) return 'Nominal wajib diisi.'
  const angka = rupiahKeAngka(nilai)
  return (Number.isSafeInteger(angka) && angka > 0) || 'Masukkan angka rupiah lebih dari 0.'
}

export function validasiTanggal(nilai, hariIni = tanggalHariIni()) {
  if (!nilai) return 'Tanggal wajib diisi.'
  const waktu = new Date(`${nilai}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nilai) || !Number.isFinite(waktu.getTime())
    || waktu.toISOString().slice(0, 10) !== nilai) return 'Masukkan tanggal yang valid.'
  return nilai <= hariIni || 'Tanggal tidak boleh di masa depan.'
}

export function validasiNama(nilai) {
  return Boolean(nilai?.trim()) || 'Kolom ini wajib diisi.'
}

export function dalamRentang(tanggal, { dari, sampai } = {}) {
  return (!dari || tanggal >= dari) && (!sampai || tanggal <= sampai)
}
