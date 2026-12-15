import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatRupiah, formatTanggal, tanggalHariIni } from '../src/utils/format.js'
import { rupiahKeAngka, validasiNominal, validasiTanggal } from '../src/utils/validasi.js'

test('nominal kosong, nol, negatif, atau berhuruf ditolak', () => {
  for (const nilai of ['', '0', '-1200', '1a2', '9999999999999999']) {
    assert.notEqual(validasiNominal(nilai), true)
  }
  assert.equal(validasiNominal('1.250.000'), true)
  assert.equal(rupiahKeAngka('1.250.000'), 1250000)
  assert.equal(formatRupiah(1250000), 'Rp 1.250.000')
})

test('transaksi memakai tanggal kalender Jakarta dan menolak tanggal yang tidak mungkin', () => {
  assert.equal(tanggalHariIni(new Date('2026-12-09T18:00:00Z')), '2026-12-10')
  assert.equal(validasiTanggal('2026-12-09', '2026-12-10'), true)
  assert.notEqual(validasiTanggal('2026-12-11', '2026-12-10'), true)
  assert.notEqual(validasiTanggal('2026-02-31', '2026-12-10'), true)
  assert.equal(formatTanggal('2026-12-09'), '9 Des 2026')
})
