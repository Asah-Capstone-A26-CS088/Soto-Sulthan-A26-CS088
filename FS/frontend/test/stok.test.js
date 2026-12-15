import test from 'node:test'
import assert from 'node:assert/strict'

const pembelian = { tanggal: '2026-12-15', nama_bahan: '  ayam   POTONG ', satuan: 'gram', jumlah: 750, harga: 40000 }

test('stok mengikuti pembelian yang tersimpan setelah muat ulang, tanpa menghitung ulang saldo awal', async t => {
  const data = new Map()
  const asli = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  } })
  t.after(() => {
    delete globalThis.localStorage
    if (asli) Object.defineProperty(globalThis, 'localStorage', asli)
  })
  const awal = await import('../src/api/contoh.js?awal')
  assert.equal(awal.daftarStokContoh().find(item => item.nama === 'Ayam potong').jumlah, 3)
  awal.tambahPembelianContoh(pembelian)
  awal.tambahPembelianContoh({ ...pembelian, nama_bahan: 'Ayam potong', satuan: 'kg', jumlah: 1.5 })
  awal.tambahPembelianContoh({ ...pembelian, nama_bahan: 'Jeruk', satuan: 'buah', jumlah: 8 })
  awal.tambahPembelianContoh({ ...pembelian, nama_bahan: 'jeruk', satuan: 'kg', jumlah: 2 })
  const ulang = await import('../src/api/contoh.js?ulang')
  const stok = ulang.daftarStokContoh()
  const ayam = stok.find(item => item.nama === 'Ayam potong')
  assert.equal(ayam.jumlah, 5.25)
  assert.equal(ayam.minimum, 5)
  assert.equal(stok.filter(item => item.nama.toLowerCase() === 'jeruk').length, 2)
  assert.deepEqual(ulang.daftarStokContoh(), stok)
  globalThis.localStorage.setItem = () => { throw new Error('Penuh') }
  assert.throws(() => ulang.tambahPembelianContoh(pembelian), /belum tersimpan/)
  assert.deepEqual(ulang.daftarStokContoh(), stok)
})
