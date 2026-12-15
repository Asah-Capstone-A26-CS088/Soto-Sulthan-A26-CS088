export const namaJenis = { penjualan: 'Penjualan', bahan: 'Bahan baku', biaya: 'Operasional' }

export function pilihTransaksi(data, { cari = '', jenis = '', urut = 'terbaru' }) {
  const kata = cari.trim().toLowerCase()
  const hasil = data.filter(
    r =>
      (!jenis || r.jenis === jenis) &&
      [r.nama, r.catatan, namaJenis[r.jenis]].join(' ').toLowerCase().includes(kata),
  )
  return hasil.sort((a, b) => {
    if (urut === 'terbesar' && a.nominal !== b.nominal) return b.nominal - a.nominal
    return urut === 'terlama' ? a.tanggal.localeCompare(b.tanggal) : b.tanggal.localeCompare(a.tanggal)
  })
}

export function jumlahTransaksi(data) {
  let masuk = 0,
    keluar = 0
  for (const r of data) {
    if (r.jenis === 'penjualan') masuk += r.nominal
    else keluar += r.nominal
  }
  return { masuk, keluar, selisih: masuk - keluar }
}

function kolomTeks(teks = '') {
  const aman = /^\s*[=+@-]/.test(teks) ? "'" + teks : teks
  return '"' + aman.replaceAll('"', '""') + '"'
}

export function csvTransaksi(data) {
  const baris = data.map(r => {
    const masuk = r.jenis === 'penjualan'
    return [
      r.tanggal,
      kolomTeks(r.nama),
      namaJenis[r.jenis],
      kolomTeks(r.catatan ?? ''),
      masuk ? r.nominal : 0,
      masuk ? 0 : r.nominal,
    ].join(';')
  })
  return ['Tanggal;Transaksi;Jenis;Catatan;Pemasukan;Pengeluaran', ...baris].join('\r\n')
}
