import { geserBulan } from './kalender.js'
import { buatLaporan } from './ringkasanMapper.js'

export function bulanTerakhir(periode, jumlah) {
  return Array.from({ length: jumlah }, (_, i) => geserBulan(periode + '-01', -i).slice(0, 7))
}

export function trenTransaksi(data, periode, jenis) {
  const kolom = jenis === 'penjualan' ? 'omzet' : 'biaya'
  const nominal = new Map(buatLaporan(data).baris.map(item => [item.periode, item[kolom]]))
  return bulanTerakhir(periode, 6).reverse().map(bulan => ({
    periode: bulan, nominal: nominal.get(bulan) ?? null,
  }))
}

export function pembelianBulan(data, periode) {
  const baris = data.filter(item => item.tanggal.slice(0, 7) === periode)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
  return { baris, total: baris.reduce((jumlah, item) => jumlah + item.harga, 0) }
}
