import { ArrowRight, CirclePlus, LayoutDashboard, Receipt } from 'lucide-react'
import { Link } from 'react-router-dom'
import { JudulHalaman } from '../components/Shared'

const panduan = [
  {
    judul: 'Catat penjualan', ke: '/penjualan/baru', Ikon: CirclePlus,
    langkah: ['Pilih tanggal penjualan.', 'Masukkan total uang yang diterima. Tambahkan catatan jika perlu.', 'Tekan Simpan penjualan dan tunggu pemberitahuan.'],
  },
  {
    judul: 'Catat biaya', ke: '/biaya/baru', Ikon: Receipt,
    langkah: ['Pilih tanggal saat biaya dibayar.', 'Ketik nama biaya, lalu masukkan nominal.', 'Tekan Simpan biaya.'],
  },
  {
    judul: 'Baca laporan', ke: '/', Ikon: LayoutDashboard,
    langkah: ['Pilih tanggal mulai dan akhir, lalu tekan Tampilkan laporan.', 'Bandingkan omzet dengan pengeluaran di grafik. Buka rincian atau unduh CSV untuk memeriksa angkanya.',
      'Buka Analisis AI untuk melihat laba atau rugi pada periode yang sama.'],
  },
]

export default function Panduan() {
  return (
    <>
      <JudulHalaman judul="Panduan" deskripsi="Cara mencatat transaksi dan membaca laporan warung." />
      <div className="susun-laporan">
        {panduan.map(({ judul, ke, Ikon, langkah }) => (
          <section className="panel panel-form panduan" key={ke}>
            <h2><span><Ikon size={21} aria-hidden="true" /></span>{judul}</h2>
            <ol>{langkah.map((teks) => <li key={teks}>{teks}</li>)}</ol>
            <Link to={ke} className="tombol tombol-sekunder">{judul} <ArrowRight size={16} aria-hidden="true" /></Link>
          </section>
        ))}
      </div>
    </>
  )
}
