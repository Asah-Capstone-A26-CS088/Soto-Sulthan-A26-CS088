import { tanggalHariIni } from '../utils/format.js'
import { dalamRentang } from '../utils/validasi.js'

function tanggalBulan(jarak, hari) {
  const [tahun, bulan, hariIni] = tanggalHariIni().split('-').map(Number)
  const hariAkhir = new Date(Date.UTC(tahun, bulan - jarak, 0)).getUTCDate()
  const tanggal = new Date(Date.UTC(tahun, bulan - 1 - jarak, Math.min(hari, jarak ? hariAkhir : hariIni)))
  return tanggal.toISOString().slice(0, 10)
}

const penjualanContoh = [7850000, 9180000, 8600000, 10580000, 9900000, 11250000]
const biayaContoh = [1560000, 1750000, 1470000, 1890000, 1630000, 1850000]
const hppContoh = [2670000, 3150000, 2910000, 3240000, 3060000, 3425000]

// Hanya untuk data bawaan demo. Total tiap bulan tetap sama dengan rekap awal.
function nominalHarian(total, jumlah, pola) {
  const bobot = Array.from({ length: jumlah }, (_, i) => pola[i % pola.length])
  const sum = bobot.reduce((a, b) => a + b, 0)
  const hasil = bobot.map(n => Math.round((total * n) / sum / 1000) * 1000)
  hasil[0] += total - hasil.reduce((a, b) => a + b, 0)
  return hasil
}

const contohHarian = penjualanContoh.flatMap((total, indeks) => {
  const jarak = penjualanContoh.length - indeks - 1
  const hari = Number(tanggalBulan(jarak, 31).slice(-2))
  const omzet = nominalHarian(total, hari, [48, 62, 57, 72, 93, 83, 65, 76, 68, 82, 78, 101, 94, 72, 88])
  const biaya = nominalHarian(
    biayaContoh[indeks],
    hari,
    [14, 10, 13, 13, 11, 10, 12, 18, 9, 10, 10, 19, 13, 12, 16],
  )
  const bahan = nominalHarian(
    hppContoh[indeks],
    hari,
    [15, 21, 16, 26, 38, 23, 19, 25, 26, 21, 24, 31, 23, 18, 22],
  )
  return omzet.map((nilai, i) => ({
    tanggal: tanggalBulan(jarak, i + 1),
    omzet: nilai,
    biaya: biaya[i],
    hpp: bahan[i],
  }))
})

const transaksiAwal = contohHarian.flatMap(({ tanggal, omzet, biaya }) => [
  {
    id: 'p-' + tanggal,
    tanggal,
    jenis: 'penjualan',
    nama: 'Penjualan soto',
    nominal: omzet,
    catatan: 'Rekap penjualan warung',
  },
  {
    id: 'b-' + tanggal,
    tanggal,
    jenis: 'biaya',
    nama: 'Biaya operasional',
    nominal: biaya,
    catatan: 'Rekap operasional warung',
  },
])

const pembelianAwal = [
  {
    id: 'bb-1',
    tanggal: tanggalBulan(0, 6),
    nama_bahan: 'Ayam potong',
    jumlah: 25,
    satuan: 'kg',
    harga: 875000,
  },
  { id: 'bb-2', tanggal: tanggalBulan(0, 5), nama_bahan: 'Beras', jumlah: 20, satuan: 'kg', harga: 310000 },
  { id: 'bb-3', tanggal: tanggalBulan(0, 3), nama_bahan: 'Soun', jumlah: 4, satuan: 'kg', harga: 96000 },
]

const stokAwal = [
  { nama: 'Ayam potong', jumlah: 3, minimum: 5, satuan: 'kg' },
  { nama: 'Beras', jumlah: 12, minimum: 5, satuan: 'kg' },
  { nama: 'Soun', jumlah: 4, minimum: 2, satuan: 'kg' },
  { nama: 'Gas LPG', jumlah: 1, minimum: 2, satuan: 'tabung' },
]

const riwayatAwal = [
  {
    id: 'ai-1',
    tanggal: tanggalBulan(0, 8),
    dari: tanggalBulan(1, 1),
    sampai: tanggalBulan(1, 30),
    kesimpulan:
      'Penjualan soto menutup biaya bahan baku dan operasional. Gaji menjadi pengeluaran rutin terbesar pada periode ini. Catat pembelian ayam setiap hari agar perubahan harga bahan mudah terlihat.',
  },
  {
    id: 'ai-2',
    tanggal: tanggalBulan(1, 7),
    dari: tanggalBulan(2, 1),
    sampai: tanggalBulan(2, 28),
    kesimpulan:
      'Warung mencatat laba pada periode ini. Cek kebutuhan gas dan bahan dapur setiap minggu untuk mengurangi pembelian mendadak.',
  },
]

const salinan = new Map()

function baca(kunci, awal) {
  if (salinan.has(kunci)) return salinan.get(kunci)
  try {
    const data = JSON.parse(globalThis.localStorage?.getItem(`soto-contoh/${kunci}`) ?? 'null')
    return Array.isArray(data) ? data : awal
  } catch {
    return awal
  }
}

function simpan(kunci, data) {
  try {
    globalThis.localStorage.setItem(`soto-contoh/${kunci}`, JSON.stringify(data))
    salinan.delete(kunci)
  } catch {
    if (kunci === 'pembelian' && (typeof window !== 'undefined' || 'localStorage' in globalThis)) {
      throw new Error('Pembelian dan stok belum tersimpan. Periksa izin atau ruang penyimpanan browser lalu coba lagi.')
    }
    // Sesi tetap bisa dipakai jika browser memblokir penyimpanan lokal.
    salinan.set(kunci, data)
  }
}

export function transaksiContoh(rentang) {
  return baca('transaksi', transaksiAwal)
    .filter(item => dalamRentang(item.tanggal, rentang))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
}

export function tambahTransaksiContoh(jenis, body) {
  const item = {
    id: String(globalThis.crypto.getRandomValues(new Uint32Array(2))),
    tanggal: body.tanggal,
    jenis,
    nama: body.nama_biaya ?? 'Penjualan soto',
    nominal: body.total_pendapatan ?? body.nominal,
    catatan: body.catatan,
  }
  simpan('transaksi', [item, ...baca('transaksi', transaksiAwal)])
  return item
}

// Rekap HPP harian sudah mencakup pembelian bawaan demo.
export function riwayatContoh(rentang) {
  const bahan = contohHarian.filter(r => dalamRentang(r.tanggal, rentang)).map(({ tanggal, hpp }) => ({
    id: 'hpp-' + tanggal, tanggal, jenis: 'bahan', nominal: hpp,
    nama: 'Bahan baku', catatan: 'Rekap pembelian harian',
  }))
  for (const item of daftarPembelianContoh()) {
    if (pembelianAwal.some(awal => awal.id === item.id) || !dalamRentang(item.tanggal, rentang)) continue
    bahan.push({
      id: 'bahan-' + item.id, tanggal: item.tanggal, jenis: 'bahan', nominal: item.harga,
      nama: item.nama_bahan || 'Bahan baku',
      catatan: item.jumlah != null && item.satuan ? item.jumlah.toLocaleString('id-ID') + ' ' + item.satuan : '',
    })
  }
  return [...transaksiContoh(rentang), ...bahan]
}

export function ringkasanContoh(rentang, harian = false) {
  const periode = new Map()
  function ambil(tanggal) {
    const bulan = harian ? tanggal : tanggal.slice(0, 7)
    if (!periode.has(bulan))
      periode.set(bulan, {
        ...(harian ? { tanggal } : { bulan }),
        total_pendapatan: 0,
        total_hpp: 0,
        total_operasional: 0,
      })
    return periode.get(bulan)
  }

  const kolom = { penjualan: 'total_pendapatan', biaya: 'total_operasional', bahan: 'total_hpp' }
  for (const item of riwayatContoh(rentang)) {
    ambil(item.tanggal)[kolom[item.jenis]] += item.nominal
  }
  return [...periode.keys()].sort().map(kunci => periode.get(kunci))
}

export function simpanAnalisisContoh(rentang, kesimpulan) {
  simpan('riwayat-ai', [
    {
      id: String(globalThis.crypto.getRandomValues(new Uint32Array(2))),
      tanggal: tanggalHariIni(),
      kesimpulan,
      dari: rentang.dari,
      sampai: rentang.sampai,
    },
    ...baca('riwayat-ai', riwayatAwal),
  ])
}

export function riwayatAIContoh() {
  return baca('riwayat-ai', riwayatAwal)
}

export function daftarPembelianContoh() {
  return [...baca('pembelian', pembelianAwal)].sort((a, b) => b.tanggal.localeCompare(a.tanggal))
}

export function tambahPembelianContoh(body) {
  const item = { id: String(globalThis.crypto.getRandomValues(new Uint32Array(2))), ...body }
  simpan('pembelian', [item, ...daftarPembelianContoh()])
  return item
}

// Saldo awal sudah mencakup tiga pembelian bawaan. Gunakan satu sumber
// penyimpanan agar membuka halaman stok berulang kali tidak menambah saldo.
export function daftarStokContoh() {
  const daftar = new Map()
  function tambah(nama, satuan, jumlah, minimum = null) {
    const label = nama.trim().replace(/\s+/g, ' ')
    const unit = satuan === 'gram' ? 'kg' : satuan
    const kunci = JSON.stringify([label.toLowerCase(), unit])
    const stok = daftar.get(kunci) ?? { nama: label, satuan, jumlah: 0, minimum }
    const faktor = satuan === stok.satuan ? 1 : satuan === 'gram' ? 0.001 : 1000
    stok.jumlah = Number((stok.jumlah + jumlah * faktor).toPrecision(14))
    daftar.set(kunci, stok)
  }

  for (const item of stokAwal) tambah(item.nama, item.satuan, item.jumlah, item.minimum)
  for (const item of daftarPembelianContoh().reverse()) {
    if (!pembelianAwal.some(awal => awal.id === item.id)) tambah(item.nama_bahan, item.satuan, item.jumlah)
  }
  return [...daftar.values()]
}
