import { useState, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Download,
  Search,
  CalendarDays,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  ChevronRight,
  ChevronLeft,
  ShoppingBasket,
  Store,
  Receipt,
  ChevronDown,
} from 'lucide-react'
import { getRiwayat } from '../api/services'
import { useFetch } from '../hooks/useFetch'
import { FilterPeriode, useFilterPeriode } from '../components/FilterPeriode'
import { JudulHalaman } from '../components/Shared'
import { EmptyState, ErrorState, Loading } from '../components/States'
import { formatRupiah, formatTanggal } from '../utils/format'
import { periode } from '../utils/formatPeriode'
import { csvTransaksi, jumlahTransaksi, namaJenis, pilihTransaksi } from '../utils/riwayat'
import './Riwayat.css'

const ikonJenis = { penjualan: Store, bahan: ShoppingBasket, biaya: Receipt }
const ukuran = 6

function Transaksi({ item }) {
  const { jenis, tanggal, nama, catatan, nominal } = item
  const Ikon = ikonJenis[jenis]
  const masuk = jenis === 'penjualan'
  return (
    <details className={'entry jenis-' + jenis}>
      <summary>
        <time dateTime={tanggal}>{formatTanggal(tanggal)}</time>
        <span className="title">
          <i>
            <Ikon size={18} aria-hidden="true" />
          </i>
          <span>
            <b>{nama}</b>
            {catatan && <small>{catatan}</small>}
          </span>
        </span>
        <span className="tag">{namaJenis[jenis]}</span>
        <strong>
          {masuk ? '+ ' : '− '}
          {formatRupiah(nominal)}
        </strong>
        <ChevronRight className="chev" size={16} aria-hidden="true" />
      </summary>
      <div className="extra">
        <span>
          {namaJenis[jenis]} · {formatTanggal(tanggal)}
        </span>
        <span>Catatan · {catatan || '—'}</span>
        <span>
          {masuk ? 'Pemasukan' : 'Pengeluaran'} · {formatRupiah(nominal)}
        </span>
      </div>
    </details>
  )
}

function Total({ hasil }) {
  const { masuk, keluar, selisih } = jumlahTransaksi(hasil)
  return (
    <section className="totals" aria-label="Total transaksi tersaring" aria-live="polite">
      {[
        ['Pemasukan', masuk, ArrowUpRight, 'in'],
        ['Pengeluaran', keluar, ArrowDownLeft, 'out'],
        ['Selisih', selisih, Wallet, selisih < 0 ? 'loss' : 'profit'],
      ].map(([label, nilai, Ikon, warna]) => (
        <div key={label} className={'panel ' + warna}>
          <i>
            <Ikon size={21} aria-hidden="true" />
          </i>
          <div>
            <h3>{label}</h3>
            <strong>
              {nilai < 0 ? '− ' : ''}
              {formatRupiah(Math.abs(nilai))}
            </strong>
          </div>
        </div>
      ))}
    </section>
  )
}

function Unduh({ hasil, rentang }) {
  function unduh() {
    const csv = new Blob(['\uFEFF', csvTransaksi(hasil)], { type: 'text/csv;charset=utf-8' })
    const tautan = document.createElement('a')
    tautan.download = 'Transaksi-' + rentang.dari + '-' + rentang.sampai + '.csv'
    tautan.href = URL.createObjectURL(csv)
    tautan.click()
    setTimeout(() => URL.revokeObjectURL(tautan.href), 1000)
  }
  return (
    <button className="tombol tombol-sekunder jump" onClick={unduh}>
      <Download size={17} />
      Unduh CSV
    </button>
  )
}

function Daftar({ hasil }) {
  const [halaman, pilih] = useState(0)
  const awal = halaman * ukuran
  const akhir = Math.min(awal + ukuran, hasil.length)
  return (
    <>
      <div className="heading">
        <span>Tanggal</span>
        <span>Transaksi</span>
        <span>Jenis</span>
        <span>Nominal</span>
      </div>
      {hasil.slice(awal, akhir).map(item => (
        <Transaksi key={item.id} item={item} />
      ))}
      <div className="row pages">
        <span aria-live="polite">
          {awal + 1}–{akhir} dari {hasil.length} transaksi
        </span>
        <div>
          <button aria-label="Sebelumnya" disabled={halaman === 0} onClick={() => pilih(halaman - 1)}>
            <ChevronLeft size={18} />
          </button>
          <button
            aria-label="Berikutnya"
            disabled={akhir === hasil.length}
            onClick={() => pilih(halaman + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </>
  )
}

export default function Riwayat() {
  const filter = useFilterPeriode()
  const { rentang, permintaan, aktif, masalah } = filter
  const [params, ubahParams] = useSearchParams()
  const jenis = Object.hasOwn(namaJenis, params.get('jenis')) ? params.get('jenis') : ''
  const [cari, ketik] = useState('')
  const [urut, urutkan] = useState('terbaru')
  const muat = useCallback(({ signal }) => getRiwayat({ rentang: permintaan.rentang, signal }), [permintaan])
  const { data, loading, error, cobaLagi } = useFetch(muat)
  const siap = aktif && !masalah && !loading && !error
  const hasil = pilihTransaksi(data ?? [], { jenis, cari, urut })
  function pilihJenis(tipe) {
    ubahParams(tipe ? { jenis: tipe } : {}, { replace: true })
  }
  function reset() {
    pilihJenis('')
    ketik('')
    urutkan('terbaru')
  }
  return (
    <div className="analisis dashboard history">
      <JudulHalaman
        contoh
        judul="Riwayat transaksi"
        aksi={siap && hasil.length > 0 ? <Unduh hasil={hasil} rentang={rentang} /> : null}
      />
      <FilterPeriode
        filter={filter}
        aksi="Tampilkan riwayat"
        label="Periode riwayat transaksi"
        sibuk={aktif && loading}
      />
      {!aktif && !masalah && (
        <p className="teks-redup" role="status">
          Tekan Tampilkan riwayat untuk melihat transaksi periode ini.
        </p>
      )}
      {aktif && loading && <Loading teks="Memuat riwayat transaksi…" />}
      {aktif && !loading && error && <ErrorState pesan={error} cobaLagi={cobaLagi} />}
      {siap && (
        <>
          <div className="period">
            <CalendarDays size={17} />
            {periode(rentang)}
          </div>
          <Total hasil={hasil} />
          <section className="panel list">
            <div className="tools">
              <h2>
                Daftar transaksi <span>{hasil.length}</span>
              </h2>
              <label className="find">
                <Search size={17} />
                <input
                  aria-label="Cari nama atau catatan"
                  placeholder="Cari nama atau catatan"
                  type="search"
                  value={cari}
                  onChange={e => ketik(e.target.value)}
                />
              </label>
              <label>
                <select aria-label="Jenis transaksi" value={jenis} onChange={e => pilihJenis(e.target.value)}>
                  <option value="">Semua jenis</option>
                  {Object.entries(namaJenis).map(([nilai, label]) => (
                    <option value={nilai} key={nilai}>
                      {label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </label>
              <label>
                <select aria-label="Urutan" value={urut} onChange={e => urutkan(e.target.value)}>
                  <option value="terbaru">Terbaru</option>
                  <option value="terlama">Terlama</option>
                  <option value="terbesar">Terbesar</option>
                </select>
                <ChevronDown size={15} />
              </label>
            </div>
            {hasil.length ? (
              <Daftar hasil={hasil} key={JSON.stringify([jenis, cari, urut])} />
            ) : (
              <EmptyState
                judul={
                  data.length ? 'Tidak ada transaksi yang sesuai' : 'Belum ada transaksi pada periode ini'
                }
                pesan={
                  data.length ? 'Coba kata kunci atau jenis transaksi lain.' : 'Coba pilih tanggal lain.'
                }
                anak={
                  data.length ? (
                    <button className="tombol tombol-sekunder" onClick={reset}>
                      Atur ulang filter
                    </button>
                  ) : null
                }
              />
            )}
          </section>
        </>
      )}
    </div>
  )
}
