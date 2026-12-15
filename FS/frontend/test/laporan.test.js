import test from 'node:test'
import assert from 'node:assert/strict'
import { laporanPeriode, csvLaporan } from '../src/utils/laporan.js'
import { ringkasanContoh, tambahTransaksiContoh, tambahPembelianContoh } from '../src/api/contoh.js'
import { hitungAnalisis, periodeCepat } from '../src/utils/analisis.js'

const rentang = { dari: '2026-01-31', sampai: '2026-02-02' }
const data = [
  { tanggal: '2026-02-02', omzet: 100, biaya: 50, hpp: 20 },
  { tanggal: '2026-01-31', omzet: 500, biaya: 250, hpp: 400 },
  { tanggal: '2026-02-03', omzet: 900, biaya: 0, hpp: 0 },
]

test('laporan harian menjumlahkan kedua batas, mengurutkan rincian dan mengekspor seluruh periode', () => {
  const hasil = laporanPeriode({ data, granularitas: 'harian' }, rentang)
  assert.equal(hasil.angka.laba, -120)
  assert.equal(hasil.angka.porsiBahan, (420 / 720) * 100)
  assert.deepEqual(
    hasil.baris.map(x => x.periode),
    [rentang.dari, rentang.sampai],
  )
  const csv = csvLaporan(hasil)
  assert.match(csv, /2026-01-31;500;400;100;250;-150/)
  assert.doesNotMatch(csv, /2026-02-03/)
  assert.equal(csv.split('\r\n').length, 3)
})

test('tanggal dari baris pertama view tidak dianggap sebagai rincian harian', () => {
  const respons = { data: [{ ...data[0], bulan: '2026-02-01' }] }
  assert.throws(() => laporanPeriode(respons, rentang), /bulanan/)
  const hasil = laporanPeriode(respons, { dari: '2026-02-01', sampai: '2026-02-28' })
  assert.equal(hasil.harian, false)
  assert.equal(hasil.baris[0].periode, '2026-02')
  assert.equal(hasil.angka.laba, 30)
  assert.match(csvLaporan(hasil), /^Bulan;/)
})

test('laporan kosong, omzet nol, dan data tidak lengkap', () => {
  assert.equal(laporanPeriode({ data: [] }, rentang).angka, null)
  const harian = data => laporanPeriode({ data, granularitas: 'harian' }, rentang)
  assert.throws(() => harian([{ tanggal: rentang.dari, biaya: 2 }]))
  const nol = harian([{ tanggal: rentang.dari, omzet: 0, hpp: 0, biaya: 0 }])
  assert.equal(nol.angka.status, 'Impas')
  assert.equal(nol.angka.margin, null)
  assert.equal(nol.angka.porsiBahan, null)
})

test('laporan demo dan analisis konsisten setelah penjualan, biaya dan pembelian baru', () => {
  const bulan = periodeCepat()[1]
  const baca = () => laporanPeriode({ data: ringkasanContoh(bulan, true), granularitas: 'harian' }, bulan)
  const awal = baca().angka.laba
  const tanggal = bulan.sampai
  tambahTransaksiContoh('penjualan', { tanggal, total_pendapatan: 100000 })
  tambahTransaksiContoh('biaya', { tanggal, nama_biaya: 'Gas', nominal: 5000 })
  tambahPembelianContoh({ tanggal, nama_bahan: 'Beras', harga: 12000 })
  assert.equal(baca().angka.laba, awal + 83000)
  assert.deepEqual(baca().angka, hitungAnalisis(ringkasanContoh(bulan)))
})
