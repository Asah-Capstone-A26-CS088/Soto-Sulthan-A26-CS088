import { CircleAlert, Inbox, LoaderCircle } from 'lucide-react'

export function Loading({ teks = 'Memuat data…' }) {
  return (
    <div className="panel keadaan" role="status">
      <span className="sr-only">{teks}</span>
      <div className="skeleton lebar-pendek" aria-hidden="true" />
      <div className="skeleton" aria-hidden="true" />
      <div className="skeleton lebar-sedang" aria-hidden="true" />
    </div>
  )
}

export function EmptyState({ judul = 'Belum ada data', pesan, anak }) {
  return (
    <div className="panel keadaan">
      <Inbox size={24} aria-hidden="true" />
      <h2>{judul}</h2>
      {pesan && <p>{pesan}</p>}
      {anak}
    </div>
  )
}

export function ErrorState({ pesan, cobaLagi }) {
  return (
    <div className="kesalahan" role="alert">
      <CircleAlert size={21} aria-hidden="true" />
      <div>
        <p>{pesan}</p>
        {cobaLagi && <button type="button" className="tombol tombol-sekunder" onClick={cobaLagi}>Coba lagi</button>}
      </div>
    </div>
  )
}

export function TombolSibuk({ loading, teks, teksLoading = 'Menyimpan…', ...props }) {
  return (
    <button className="tombol tombol-utama" disabled={loading} aria-busy={loading} {...props}>
      {loading && <LoaderCircle className="putar" size={17} aria-hidden="true" />}
      {loading ? teksLoading : teks}
    </button>
  )
}
