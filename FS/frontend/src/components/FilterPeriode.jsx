import { useContext, useState } from 'react'
import { LoaderCircle, SlidersHorizontal } from 'lucide-react'
import { PeriodeLaporan } from '../hooks/periode'
import { cekRentang, periodeCepat } from '../utils/analisis'
import { RentangTanggal } from './Shared'
import '../pages/Kesimpulan.css'
import './Dashboard.css'

const labelTanggal = { dari: 'Tanggal mulai', sampai: 'Tanggal akhir' }

export function useFilterPeriode() {
  const opsi = periodeCepat()
  const [terakhir, simpan] = useContext(PeriodeLaporan)
  const [rentang, pilih] = useState(terakhir ?? opsi[1])
  const [permintaan, kirim] = useState({ rentang, buat: false })
  const aktif = rentang === permintaan.rentang
  const masalah = cekRentang(rentang)
  function terapkan() {
    if (masalah) return
    simpan(rentang)
    kirim({ rentang, buat: true })
  }
  return { opsi, rentang, pilih, permintaan, aktif, masalah, terapkan, simpan }
}

export function FilterPeriode({
  filter,
  aksi,
  sibuk,
  ikon: Ikon = SlidersHorizontal,
  label,
  teksSibuk = 'Memuat…',
}) {
  const { opsi, rentang, pilih, masalah, terapkan } = filter
  return (
    <form
      className="panel ai-filter"
      aria-label={label}
      onSubmit={event => {
        event.preventDefault()
        if (!sibuk) terapkan()
      }}
    >
      <RentangTanggal nilai={rentang} onChange={pilih} labelTanggal={labelTanggal} />
      <div className="ai-cepat">
        {opsi.map(({ label, dari, sampai }) => (
          <button
            type="button"
            key={label}
            aria-pressed={rentang.dari === dari && rentang.sampai === sampai}
            onClick={() => pilih({ dari, sampai })}
          >
            {label}
          </button>
        ))}
      </div>
      <button type="submit" className="tombol tombol-utama" disabled={!!masalah || sibuk} aria-busy={sibuk}>
        {sibuk ? <LoaderCircle className="putar" size={18} /> : <Ikon size={18} />}
        {sibuk ? teksSibuk : aksi}
      </button>
      {masalah && (
        <p className="pesan-bidang" role="alert">
          {masalah}
        </p>
      )}
    </form>
  )
}
