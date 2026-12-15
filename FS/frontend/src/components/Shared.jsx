import { RentangTanggal } from './Kalender'

export { RentangTanggal }

export function JudulHalaman({ judul, deskripsi, contoh = false, aksi }) {
  return (
    <header className="judul-halaman">
      <div>
        <div className="baris-judul">
          <h1>{judul}</h1>
          {contoh && <span className="label-contoh">Data contoh</span>}
        </div>
        {deskripsi && <p>{deskripsi}</p>}
      </div>
      {aksi}
    </header>
  )
}
