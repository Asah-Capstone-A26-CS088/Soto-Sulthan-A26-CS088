import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hariDalamBulan, geserBulan, geserHari } from '../src/utils/kalender.js'

test('kalender dimulai Senin dan menempatkan 29 Februari di hari yang benar', () => {
  const hari = hariDalamBulan('2024-02-14')
  assert.deepEqual(hari.slice(0, 4), [null, null, null, '2024-02-01'])
  assert.equal(hari.at(-1), '2024-02-29')
  assert.equal(hariDalamBulan('2026-02-01').at(-1), '2026-02-28')
  assert.equal(hariDalamBulan('2026-06-10')[0], '2026-06-01')
})

test('tombol bulan dan tombol panah melintasi batas tanggal dengan benar', () => {
  assert.equal(geserBulan('2024-01-31', 1), '2024-02-29')
  assert.equal(geserBulan('2026-12-31', 1), '2027-01-31')
  assert.equal(geserBulan('2026-01-01', -1), '2025-12-01')
  assert.equal(geserHari('2024-03-01', -1), '2024-02-29')
  assert.equal(geserHari('2026-12-29', 7), '2027-01-05')
})
