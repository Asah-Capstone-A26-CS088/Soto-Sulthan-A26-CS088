import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { formatPeriode, formatTanggal, tanggalHariIni } from '../utils/format'
import { geserBulan, geserHari, hariDalamBulan } from '../utils/kalender'
import './Kalender.css'

const batas = { dari: 'Dari tanggal', sampai: 'Sampai tanggal' }
const namaHari = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const langkah = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
const tanggalLengkap = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'full', timeZone: 'Asia/Jakarta',
})

export function RentangTanggal({ nilai, onChange, disabled = false, labelTanggal = batas }) {
  const [bagian, setBagian] = useState(null)
  const id = useId()

  return (
    <>
      {Object.entries(labelTanggal).map(([kunci, label]) => (
        <div key={kunci} className="bidang">
          <span id={id + kunci}>{label}</span>
          <button type="button" disabled={disabled} className="pemicu-tanggal"
            aria-haspopup="dialog" aria-labelledby={id + kunci + ' ' + id + kunci + '-nilai'}
            onClick={() => setBagian(kunci)}>
            <CalendarDays size={18} aria-hidden="true" />
            <span id={id + kunci + '-nilai'}>{nilai[kunci] ? formatTanggal(nilai[kunci]) : 'Pilih tanggal'}</span>
          </button>
        </div>
      ))}
      {bagian && !disabled && (
        <Kalender awal={bagian} nilai={nilai} tutup={() => setBagian(null)} onChange={onChange} />
      )}
    </>
  )
}

function Kalender({ awal, nilai, tutup, onChange }) {
  const hariIni = tanggalHariIni()
  const [pilihan, setPilihan] = useState(nilai)
  const [aktif, setAktif] = useState(awal)
  const [fokus, setFokus] = useState(nilai[awal] || nilai.dari || nilai.sampai || hariIni)
  const dialog = useRef(null)
  const hariFokus = useRef(null)
  const pindahFokus = useRef(false)
  const judul = useId()
  const terbalik = pilihan.dari && pilihan.sampai && pilihan.dari > pilihan.sampai
  const bulan = formatPeriode(fokus.slice(0, 7))

  useLayoutEffect(() => {
    const panel = dialog.current
    panel.showModal()
    hariFokus.current?.focus()
    return () => panel.close()
  }, [])

  useEffect(() => {
    if (pindahFokus.current) {
      hariFokus.current?.focus()
      pindahFokus.current = false
    }
  }, [fokus])

  function pilihHari(tanggal) {
    setFokus(tanggal)
    setPilihan({ ...pilihan, [aktif]: tanggal })
    if (aktif === 'dari') setAktif('sampai')
  }

  function navigasiHari(event) {
    const { key } = event
    let tujuan
    if (Object.hasOwn(langkah, key)) {
      tujuan = geserHari(fokus, langkah[key])
    } else if (key === 'PageUp' || key === 'PageDown') {
      const jarak = event.shiftKey ? 12 : 1
      tujuan = geserBulan(fokus, key === 'PageUp' ? -jarak : jarak)
    } else {
      return
    }
    event.preventDefault()
    pindahFokus.current = true
    setFokus(tujuan)
  }

  return (
    <dialog className="kalender" ref={dialog} aria-labelledby={judul}
      onCancel={tutup} onClick={(event) => { if (event.target === dialog.current) tutup() }}>
      <div className="kalender-isi">
        <header>
          <h2 id={judul}>Pilih rentang tanggal</h2>
          <button type="button" aria-label="Tutup kalender" onClick={tutup}><X size={21} /></button>
        </header>
        <div className="kalender-batas">
          {Object.entries(batas).map(([kunci, label]) => (
            <button type="button" key={kunci} aria-pressed={aktif === kunci} onClick={() => {
              setAktif(kunci)
              if (pilihan[kunci]) setFokus(pilihan[kunci])
            }}>
              <span>{label}</span>
              <strong>{pilihan[kunci] ? formatTanggal(pilihan[kunci]) : 'Pilih tanggal'}</strong>
            </button>
          ))}
        </div>
        <div className="kalender-bulan">
          <button type="button" aria-label="Bulan sebelumnya" onClick={() => setFokus(geserBulan(fokus, -1))}>
            <ChevronLeft size={20} />
          </button>
          <h3 aria-live="polite">{bulan}</h3>
          <button type="button" aria-label="Bulan berikutnya" onClick={() => setFokus(geserBulan(fokus, 1))}>
            <ChevronRight size={20} />
          </button>
        </div>
        <div className="kalender-grid" role="group" aria-label={batas[aktif]} onKeyDown={navigasiHari}>
          {namaHari.map((nama) => <span key={nama} aria-hidden="true">{nama}</span>)}
          {hariDalamBulan(fokus).map((tanggal, i) => {
            if (!tanggal) return <span key={i} aria-hidden="true" />
            const dipilih = tanggal === pilihan.dari || tanggal === pilihan.sampai
            const diDalam = pilihan.dari && tanggal > pilihan.dari && tanggal < pilihan.sampai
            return (
              <button type="button" key={tanggal} aria-current={tanggal === hariIni ? 'date' : undefined}
                className={diDalam ? 'dalam-rentang' : undefined} aria-pressed={dipilih}
                ref={tanggal === fokus ? hariFokus : null} tabIndex={tanggal === fokus ? 0 : -1}
                aria-label={tanggalLengkap.format(new Date(tanggal))} onClick={() => pilihHari(tanggal)}>
                {Number(tanggal.slice(-2))}
              </button>
            )
          })}
        </div>
        <div className="kalender-cepat">
          <button type="button" onClick={() => pilihHari(hariIni)}>Hari ini</button>
          <button type="button" disabled={!pilihan[aktif]} onClick={() => setPilihan({ ...pilihan, [aktif]: '' })}>
            {aktif === 'dari' ? 'Hapus tanggal awal' : 'Hapus tanggal akhir'}
          </button>
        </div>
        {terbalik && <p role="alert" className="pesan-bidang">Tanggal akhir harus sama atau setelah tanggal awal.</p>}
        <footer>
          <button type="button" className="tombol tombol-sekunder"
            onClick={() => { setPilihan({ dari: '', sampai: '' }); setAktif('dari'); setFokus(hariIni) }}>
            Atur ulang
          </button>
          <button type="button" className="tombol tombol-utama" disabled={Boolean(terbalik)}
            onClick={() => { onChange(pilihan); tutup() }}>Terapkan</button>
        </footer>
      </div>
    </dialog>
  )
}
