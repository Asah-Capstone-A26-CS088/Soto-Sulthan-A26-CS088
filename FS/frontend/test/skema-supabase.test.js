import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buatLaporan } from '../src/utils/ringkasanMapper.js'

test('laporan memakai kolom dari view Supabase Sistem Keuangan Soto Sulthan', () => {
  const hasil = buatLaporan([{
    bulan: '2026-12', total_pemasukan: '1800000.00',
    total_pembelian_bahan: 600000, total_biaya_operasional: '200000.00', laba_bersih: 1000000,
  }])

  assert.deepEqual(hasil.baris, [{
    periode: '2026-12', omzet: 1800000, hpp: 600000,
    labaKotor: 1200000, biaya: 200000, labaBersih: 1000000,
  }])
  assert.deepEqual(hasil.kolomTambahan, [])
})
