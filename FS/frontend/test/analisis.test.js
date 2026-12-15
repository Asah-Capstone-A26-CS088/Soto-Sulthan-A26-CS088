import test from 'node:test'
import assert from 'node:assert/strict'
import { periodeCepat, hitungAnalisis, pilihRingkasan, cekRentang, narasiLokal } from '../src/utils/analisis.js'

const hariIni = '2026-01-03'
const [minggu, bulan, lalu] = periodeCepat(hariIni)
const data = [
  { bulan: '2025-12', total_pemasukan: '8000000.00', total_pembelian_bahan: 3000000, total_biaya_operasional: 1500000 },
  { bulan: '2026-01', total_pemasukan: 0, total_pembelian_bahan: 5000000, total_biaya_operasional: 0 },
]

test('tujuh hari inklusif, perpindahan tahun dan Februari kabisat', () => {
  assert.equal(minggu.dari, '2025-12-28')
  assert.equal(bulan.dari, '2026-01-01')
  assert.equal(lalu.dari, '2025-12-01')
  assert.equal(lalu.sampai, '2025-12-31')
  assert.equal(periodeCepat('2024-03-04')[2].sampai, '2024-02-29')
})

test('tanggal wajib, tidak terbalik, dan tidak di masa depan', () => {
  assert.ok(cekRentang({ dari: '', sampai: hariIni }, hariIni))
  assert.ok(cekRentang({ dari: hariIni, sampai: '2026-01-01' }, hariIni))
  assert.ok(cekRentang({ dari: hariIni, sampai: '2026-01-04' }, hariIni))
  assert.equal(cekRentang({ dari: hariIni, sampai: hariIni }, hariIni), '')
})

test('laporan bulanan lama disaring dan tidak dipakai untuk potongan bulan', () => {
  assert.deepEqual(pilihRingkasan({ data }, lalu, hariIni), [data[0]])
  assert.deepEqual(pilihRingkasan({ data }, bulan, hariIni), [data[1]])
  assert.throws(() => pilihRingkasan({ data }, minggu, hariIni), /bulanan/)
  assert.deepEqual(pilihRingkasan({ data, from: minggu.dari, to: minggu.sampai }, minggu, hariIni), data)
  assert.throws(() => pilihRingkasan({ data, from: lalu.dari, to: lalu.sampai }, minggu, hariIni))
})

test('menghitung laba, margin, dan rugi lintas bulan dari seluruh komponen', () => {
  const hasil = hitungAnalisis([data[0]])
  assert.equal(hasil.laba, 3500000)
  assert.equal(hasil.margin, 43.75)
  assert.match(narasiLokal(hasil).teks, /37,5%/)
  assert.equal(hitungAnalisis(data).laba, -1500000)
  assert.equal(hitungAnalisis([data[1]]).margin, null)
  assert.match(narasiLokal(hitungAnalisis([data[1]])).teks, /rugi/i)
})

test('impas, tanpa biaya, data kosong dan data tidak lengkap dibedakan', () => {
  assert.equal(hitungAnalisis([]), null)
  assert.throws(() => hitungAnalisis([{ bulan: '2026-01', omzet: 1000 }]))
  const impas = hitungAnalisis([{ omzet: 0.3, hpp: 0.1, biaya: 0.2 }])
  assert.equal(impas.laba, 0)
  assert.match(narasiLokal(impas).teks, /impas/)
  const tanpa = hitungAnalisis([{ omzet: 2500, hpp: 0, biaya: 0 }])
  assert.equal(tanpa.porsiBahan, null)
  assert.doesNotMatch(narasiLokal(tanpa).teks, /NaN|Infinity/)
})
