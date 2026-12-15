import api from './axios.js'
import { narasiLokal, periodeSesuai } from '../utils/analisis.js'
import { laporanPeriode } from '../utils/laporan.js'
import { sesiPemilik } from '../utils/login.js'
import {
  simpanAnalisisContoh, daftarPembelianContoh, riwayatAIContoh, ringkasanContoh,
  daftarStokContoh, tambahPembelianContoh, tambahTransaksiContoh, riwayatContoh,
} from './contoh.js'

export const pakaiMock = import.meta.env?.MODE === 'demo'
  || import.meta.env?.VITE_USE_MOCK === 'true'

async function denganJeda(proses, signal) {
  await new Promise((selesai) => setTimeout(selesai, 500))
  signal?.throwIfAborted()
  return proses()
}

const kunciDemo = 'soto-contoh/sesi-google'
const pemilikDemo = { email: 'pemilik@example.com' }

// Express menangani OAuth dan cookie HttpOnly. Browser hanya menerima profil sesi.
export async function periksaSesi(signal) {
  if (pakaiMock) return sessionStorage.getItem(kunciDemo) === 'aktif' ? pemilikDemo : null
  const { data } = await api.get('/api/auth/session', { signal })
  const pemilik = sesiPemilik(data)
  if (data?.user && !pemilik) throw Object.assign(new Error('Akses ditolak.'), { status: 403 })
  return pemilik
}

export function masukGoogle() {
  if (pakaiMock) return denganJeda(() => {
    sessionStorage.setItem(kunciDemo, 'aktif')
    return pemilikDemo
  })
  window.location.assign(api.getUri({ url: '/api/auth/google' }))
}

export async function keluarPemilik() {
  if (pakaiMock) {
    sessionStorage.removeItem(kunciDemo)
    return
  }
  try {
    await api.post('/api/auth/logout')
  } catch (error) {
    if (error.status !== 401) throw error
  }
}

export async function aturUlangSandi(token, sandi) {
  if (pakaiMock) return denganJeda(() => {
    if (token !== 'demo') return false
    sessionStorage.removeItem(kunciDemo)
    return true
  })
  try {
    const { status, data } = await api.post('/api/auth/reset-password', {
      token_hash: token, new_password: sandi,
    })
    if (status === 204 || (typeof data?.message === 'string' && data.message && !data.error)) return true
    throw new Error('Perubahan kata sandi belum dapat dikonfirmasi. Coba masuk dengan kata sandi baru.')
  } catch (error) {
    if ([400, 401, 403, 410].includes(error.status)) return false
    if (error.status === 422) throw new Error('Kata sandi ditolak. Coba kata sandi lain yang lebih kuat.')
    throw error
  }
}

export async function simpanPenjualan(body) {
  if (pakaiMock) return denganJeda(() => ({
    message: 'Penjualan berhasil disimpan.',
    data: [tambahTransaksiContoh('penjualan', body)],
  }))
  return (await api.post('/api/penjualan', body)).data
}

export async function simpanBiaya(body) {
  if (pakaiMock) return denganJeda(() => ({
    message: 'Biaya operasional berhasil disimpan.',
    data: [tambahTransaksiContoh('biaya', body)],
  }))
  return (await api.post('/api/operasional', body)).data
}

export async function getRingkasan({ signal, rentang } = {}) {
  if (pakaiMock) return denganJeda(() => ringkasanContoh(rentang), signal)
  const { data } = await api.get('/api/ringkasan', { signal })
  if (!Array.isArray(data?.data)) throw new Error('Data ringkasan tidak dapat dibaca.')
  return data.data
}

export async function getLaporan(rentang, signal) {
  const params = { from: rentang.dari, to: rentang.sampai }
  const respons = pakaiMock
    ? await denganJeda(() => ({ ...params, granularitas: 'harian', data: ringkasanContoh(rentang, true) }), signal)
    : (await api.get('/api/ringkasan', { params, signal })).data
  return laporanPeriode(respons, rentang)
}

export async function getAnalisis(rentang, { signal, buat }) {
  const params = { from: rentang.dari, to: rentang.sampai }
  const { angka, sesuai } = await getLaporan(rentang, signal)
  if (!angka) return null
  const lokal = { angka, ...narasiLokal(angka) }
  if (pakaiMock) {
    if (buat) simpanAnalisisContoh(rentang, lokal.teks + '\n\n' + lokal.saran)
    return { ...lokal, judul: 'Kesimpulan AI' }
  }

  // Endpoint lama menganalisis semua periode. Jangan tampilkan teksnya untuk periode tertentu.
  if (!sesuai) {
    return { ...lokal, info: 'AI per periode belum tersedia. Ringkasan ini dihitung dari laporan bulanan.' }
  }
  if (!buat) return lokal
  try {
    const { data } = await api.get('/api/ai-kesimpulan', { params, signal, timeout: 30_000 })
    if (!periodeSesuai(data, rentang) || typeof data.kesimpulan !== 'string' || !data.kesimpulan.trim()) {
      return { ...lokal, info: 'Hasil AI untuk periode ini belum tersedia. Ringkasan dihitung dari laporan.' }
    }
    return { ...lokal, teks: data.kesimpulan.trim(), judul: 'Kesimpulan AI' }
  } catch (error) {
    if (signal.aborted) throw error
    return { ...lokal, info: 'AI belum bisa dihubungi. Angka laporan tetap tersedia. Tekan Analisis keuangan untuk mencoba lagi.' }
  }
}

export async function getRiwayat({ signal, rentang, jenis } = {}) {
  // TODO endpoint: GET /api/penjualan?from=&to= dan /api/operasional?from=&to= → { data: transaksi[] }.
  return denganJeda(() => riwayatContoh(rentang)
    .filter(item => !jenis || item.jenis === jenis)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal)), signal)
}

export async function getPembelian({ signal } = {}) {
  // TODO endpoint: GET /api/bahan-baku → { data: pembelian[] }.
  return denganJeda(daftarPembelianContoh, signal)
}

export async function simpanPembelian(body) {
  // TODO endpoint: POST /api/bahan-baku { tanggal, nama_bahan, jumlah, satuan, harga } → { message, data }.
  return denganJeda(() => ({
    message: 'Pembelian tersimpan di browser ini. Stok diperbarui.',
    data: tambahPembelianContoh(body),
  }))
}

export async function getStok({ signal } = {}) {
  // TODO endpoint: GET /api/stok → { data: [{ nama, jumlah, minimum, satuan }] }.
  return denganJeda(daftarStokContoh, signal)
}

export async function getRiwayatAI({ signal } = {}) {
  // TODO endpoint: GET /api/riwayat-ai → { data: [{ id, tanggal, dari, sampai, kesimpulan }] }.
  return denganJeda(riwayatAIContoh, signal)
}
