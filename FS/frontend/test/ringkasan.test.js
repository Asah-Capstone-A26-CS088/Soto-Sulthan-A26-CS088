import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buatLaporan, petakanRingkasan } from '../src/utils/ringkasanMapper.js'

test('menerjemahkan bulan dan angka desimal dari view serta menghitung laba', () => {
  assert.deepEqual(petakanRingkasan({
    bulan: '2026-12-01T00:00:00Z',
    total_penjualan: '2500000.00', total_hpp: '970000', total_operasional: '250000',
  }), {
    periode: '2026-12', omzet: 2500000, hpp: 970000,
    labaKotor: 1530000, biaya: 250000, labaBersih: 1280000,
  })
})

test('angka nol dan laba negatif dipertahankan, nilai yang tidak diketahui tetap kosong', () => {
  assert.deepEqual(petakanRingkasan({
    tahun: 2026, bulan: 9, total_pendapatan: 0, total_biaya: '55000', laba: '-55000',
  }), {
    periode: '2026-09', omzet: 0, hpp: null,
    labaKotor: null, biaya: 55000, labaBersih: -55000,
  })
})

test('laporan mengurutkan bulan dan mempertahankan kolom sumber baru', () => {
  const terakhir = { bulan: '2026-12', jumlah_struk: 12 }
  const awal = { bulan: '2026-11', total_penjualan: 2500000 }
  const laporan = buatLaporan([terakhir, awal])
  assert.deepEqual(laporan.baris.map(({ periode }) => periode), ['2026-11', '2026-12'])
  assert.deepEqual(laporan.kolomTambahan, ['jumlah_struk'])
  assert.equal(laporan.mentah[1].jumlah_struk, 12)
})
