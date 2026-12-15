import { useCallback } from 'react'
import { ArrowLeft, SlidersHorizontal, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useFetch } from '../hooks/useFetch'
import { EmptyState, ErrorState, Loading } from './States'
import { getAnalisis, getLaporan, pakaiMock } from '../api/services'
import { cekRentang } from '../utils/analisis'
import { JudulHalaman } from './Shared'
import { FilterPeriode, useFilterPeriode } from './FilterPeriode'

export function HalamanPeriode({ ai = false, children }) {
  const navigasi = useNavigate()
  const filter = useFilterPeriode()
  const { rentang, permintaan, aktif, masalah, simpan } = filter
  const muat = useCallback(
    async ({ signal }) => {
      if (cekRentang(permintaan.rentang)) return null
      return ai
        ? getAnalisis(permintaan.rentang, { signal, buat: permintaan.buat })
        : getLaporan(permintaan.rentang, signal)
    },
    [permintaan, ai],
  )
  const { data, loading, error, cobaLagi } = useFetch(muat)
  const sibuk = aktif && loading
  const aksi = ai ? 'Analisis keuangan' : 'Tampilkan laporan'
  const Ikon = ai ? Sparkles : SlidersHorizontal

  function pindah() {
    if (masalah) return
    simpan(rentang)
    navigasi(ai ? '/' : '/kesimpulan')
  }

  return (
    <div className={'analisis dashboard' + (ai ? ' halaman-ai' : '')}>
      <JudulHalaman
        contoh={pakaiMock}
        judul={ai ? 'Analisis Keuangan AI' : 'Laporan keuangan'}
        aksi={
          <button type="button" className="tombol tombol-sekunder jump" onClick={pindah} disabled={!!masalah}>
            {ai ? (
              <>
                <ArrowLeft size={18} />
                Kembali ke laporan
              </>
            ) : (
              <>
                <Sparkles size={18} />
                Analisis AI
              </>
            )}
          </button>
        }
      />
      <FilterPeriode
        filter={filter}
        aksi={aksi}
        sibuk={sibuk}
        ikon={Ikon}
        label={ai ? 'Periode analisis' : 'Periode laporan'}
        teksSibuk={ai ? 'Menganalisis…' : 'Memuat…'}
      />
      <div aria-live="polite">
        {!masalah && !aktif && (
          <p className="teks-redup" role="status">
            Tekan {aksi} untuk melihat hasil periode ini.
          </p>
        )}
        {!masalah && sibuk && <Loading teks={ai ? 'Menganalisis transaksi…' : 'Memuat laporan…'} />}
        {!masalah &&
          aktif &&
          !loading &&
          (error ? (
            <ErrorState pesan={error} cobaLagi={cobaLagi} />
          ) : data?.angka ? (
            children(data, rentang)
          ) : (
            <EmptyState
              judul="Belum ada transaksi"
              pesan="Tidak ada transaksi pada periode ini. Coba pilih tanggal lain."
            />
          ))}
      </div>
    </div>
  )
}
