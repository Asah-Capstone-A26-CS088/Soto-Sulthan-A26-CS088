import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pilihTransaksi, jumlahTransaksi, csvTransaksi } from '../src/utils/riwayat.js'
import {
  riwayatContoh,
  ringkasanContoh,
  tambahPembelianContoh,
  tambahTransaksiContoh,
} from '../src/api/contoh.js'
import { hitungAnalisis, periodeCepat } from '../src/utils/analisis.js'

const contoh = [
  {
    tanggal: '2026-12-10',
    jenis: 'penjualan',
    nominal: 125000,
    nama: 'Penjualan soto',
    catatan: 'Pesanan katering',
  },
  { tanggal: '2026-12-12', jenis: 'biaya', nominal: 50000, nama: 'Gas LPG', catatan: 'Isi ulang' },
  { tanggal: '2026-12-11', jenis: 'bahan', nominal: 92000, nama: 'Beras', catatan: '10 kg' },
]

test('cari nama dan catatan, gabungkan jenis, dan urutkan tanpa mengubah sumber', () => {
  assert.deepEqual(pilihTransaksi(contoh, { cari: '  KATERING ' }), [contoh[0]])
  assert.deepEqual(pilihTransaksi(contoh, { jenis: 'biaya', cari: 'gas' }), [contoh[1]])
  assert.deepEqual(pilihTransaksi(contoh, { jenis: 'bahan', cari: 'gas' }), [])
  assert.deepEqual(
    pilihTransaksi(contoh, {}).map(r => r.nominal),
    [50000, 92000, 125000],
  )
  assert.deepEqual(
    pilihTransaksi(contoh, { urut: 'terlama' }).map(r => r.nominal),
    [125000, 92000, 50000],
  )
  assert.deepEqual(
    pilihTransaksi(contoh, { urut: 'terbesar' }).map(r => r.nominal),
    [125000, 92000, 50000],
  )
  assert.equal(contoh[0].jenis, 'penjualan')
})
test('jumlah semua hasil termasuk luar halaman pertama, pengeluaran negatif dan hasil kosong', () => {
  assert.deepEqual(jumlahTransaksi([...contoh, ...contoh, ...contoh]), {
    masuk: 375000,
    keluar: 426000,
    selisih: -51000,
  })
  assert.deepEqual(jumlahTransaksi([]), { masuk: 0, keluar: 0, selisih: 0 })
})
test('CSV mengikuti hasil, memisahkan pengeluaran dan mengamankan catatan khusus', () => {
  const csv = csvTransaksi([{ ...contoh[1], nama: 'Gas; "LPG"', catatan: '=1+2' }])
  assert.match(csv, /"Gas; ""LPG"""/)
  assert.ok(csv.includes("'=1+2"))
  assert.match(csv, /;0;50000$/)
  assert.doesNotMatch(csv, /Beras/)
})
test('periode dan transaksi baru sesuai laporan, bahan bawaan tidak dihitung dua kali', () => {
  const [minggu, bulan, lalu] = periodeCepat()
  const tanggal = bulan.sampai
  tambahPembelianContoh({ tanggal, nama_bahan: 'Bawang putih', jumlah: 2, satuan: 'kg', harga: 34000 })
  tambahTransaksiContoh('penjualan', { tanggal, total_pendapatan: 45000, catatan: 'Pesanan' })
  tambahTransaksiContoh('biaya', { tanggal, nama_biaya: 'Air', nominal: 5000 })
  for (const rentang of [minggu, bulan, lalu, { dari: tanggal, sampai: tanggal }]) {
    const daftar = riwayatContoh(rentang)
    assert.ok(daftar.every(r => r.tanggal >= rentang.dari && r.tanggal <= rentang.sampai))
    assert.equal(daftar.filter(r => r.nama === 'Bawang putih').length, rentang === lalu ? 0 : 1)
    const data = hitungAnalisis(ringkasanContoh(rentang))
    assert.deepEqual(jumlahTransaksi(daftar), { masuk: data.omzet, keluar: data.keluar, selisih: data.laba })
  }
})
