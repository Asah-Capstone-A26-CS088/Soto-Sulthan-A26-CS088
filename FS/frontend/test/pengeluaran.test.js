import { test } from 'node:test'
import assert from 'node:assert/strict'
import { trenTransaksi, pembelianBulan } from '../src/utils/pengeluaran.js'

test('tren penjualan mengambil omzet demo dan server tanpa mencampur biaya atau laba', () => {
  const tren = trenTransaksi([
    { bulan: '2026-12', total_pendapatan: 11250000, total_operasional: 1850000 },
    { bulan: '2026-11-01', total_pemasukan: '9900000', laba_bersih: 5000000 },
    { bulan: '2026-10', total_pemasukan: 0 },
    { bulan: '2026-09', total_operasional: 200000 },
  ], '2026-12', 'penjualan')
  assert.deepEqual(tren.map(item => item.nominal), [null, null, null, 0, 9900000, 11250000])
})

test('tren biaya melewati pergantian tahun dan membedakan nol dari data yang tidak tersedia', () => {
  const tren = trenTransaksi([
    { bulan: '2027-01', total_operasional: 0 },
    { bulan: '2026-12-01', total_biaya_operasional: '150000.50' },
    { bulan: '2026-07', total_operasional: 100 },
  ], '2027-01', 'biaya')
  assert.deepEqual(tren.map(item => item.periode), ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01'])
  assert.deepEqual(tren.map(item => item.nominal), [null, null, null, null, 150000.5, 0])
})

test('filter pembelian menjumlahkan semua pembelian pada bulan dan tahun pilihan', () => {
  const daftar = [
    { tanggal: '2026-12-01', harga: 35000 },
    { tanggal: '2025-12-09', harga: 8000 },
    { tanggal: '2026-12-31', harga: 15000 },
    { tanggal: '2027-01-01', harga: 45000 },
  ]
  assert.deepEqual(pembelianBulan(daftar, '2026-12'), { baris: [daftar[2], daftar[0]], total: 50000 })
  assert.deepEqual(pembelianBulan(daftar, '2026-11'), { baris: [], total: 0 })
})
