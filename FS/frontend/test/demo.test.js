import { test } from 'node:test'
import assert from 'node:assert/strict'

test('demo membaca catatan dari tab lain sebelum menyimpan transaksi berikutnya', async () => {
  const storageAsli = globalThis.localStorage
  const penyimpanan = new Map()
  const demoA = await import('../src/api/contoh.js?tab=a')
  const demoB = await import('../src/api/contoh.js?tab=b')
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (kunci) => penyimpanan.get(kunci) ?? null,
        setItem: (kunci, nilai) => penyimpanan.set(kunci, nilai),
      },
    })
    const body = { tanggal: '2026-12-09', total_pendapatan: 12500 }
    demoA.tambahTransaksiContoh('penjualan', { ...body, catatan: 'Catatan A' })
    demoB.tambahTransaksiContoh('penjualan', { ...body, catatan: 'Catatan B' })
    demoA.tambahTransaksiContoh('penjualan', { ...body, catatan: 'Catatan C' })
    for (const demo of [demoA, demoB]) {
      assert.deepEqual(demo.transaksiContoh().map(({ catatan }) => catatan)
        .filter((catatan) => catatan.startsWith('Catatan ')).sort(), ['Catatan A', 'Catatan B', 'Catatan C'])
    }
  } finally {
    delete globalThis.localStorage
    if (storageAsli) Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storageAsli })
  }
})
