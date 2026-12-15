import { useContext, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, CalendarDays, ChartNoAxesCombined, ChevronDown, MessageSquarePlus,
  Receipt, Scale, Send, Sparkles, TrendingDown, TrendingUp, Wallet,
} from 'lucide-react'
import { ringkasanContoh, transaksiContoh } from '../api/contoh'
import { JudulHalaman } from '../components/Shared'
import { Percakapan } from '../hooks/percakapan'
import { dataAsisten, jawab } from '../utils/asisten'
import { formatPeriode, formatRupiah } from '../utils/format'
import { geserBulan, geserHari } from '../utils/kalender'
import { bulanTerakhir } from '../utils/pengeluaran'
import './Asisten.css'

const pintasan = [
  [TrendingUp, 'Analisis keuntungan', 'Berapa keuntungan saya?'],
  [TrendingDown, 'Periksa kerugian', 'Di bagian mana saya mengalami kerugian?'],
  [Receipt, 'Biaya terbesar', 'Biaya operasional apa yang paling besar?'],
  [Scale, 'Bandingkan bulan lalu', 'Bandingkan dengan bulan sebelumnya'],
]

function bacaData() {
  return dataAsisten(ringkasanContoh(), transaksiContoh())
}

function Nominal({ angka }) {
  return (
    <dl className="angka-chat">
      {angka.map(([nama, nilai]) => (
        <div key={nama}><dt>{nama}</dt><dd>{nilai}</dd></div>
      ))}
    </dl>
  )
}

function Ringkasan({ data, periode, pilih, kirim }) {
  const [terbuka, buka] = useState(false)
  const bulan = new Set([periode, ...bulanTerakhir(data.sekarang, 12), ...data.laporan.keys()])
  const baris = data.laporan.get(periode)
  const dari = periode + '-01'
  const sampai = geserHari(geserBulan(dari, 1), -1)
  return (
    <aside className="panel rekap-chat" aria-label="Ringkasan keuangan">
      <h2><ChartNoAxesCombined size={21} aria-hidden="true" /> Ringkasan keuangan</h2>
      <div className="kontrol-periode">
        <label>
          <CalendarDays size={17} aria-hidden="true" />
          <select value={periode} aria-label="Bulan laporan" onChange={event => pilih(event.target.value)}>
            {[...bulan].sort().reverse().map(item => <option key={item} value={item}>{formatPeriode(item)}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </label>
        <button type="button" aria-controls="angka-bulan" aria-expanded={terbuka} onClick={() => buka(!terbuka)}>
          {terbuka ? 'Tutup' : 'Ringkasan'} <ChevronDown size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="isi-rekap" id="angka-bulan" data-terbuka={terbuka}>
        {periode === data.sekarang && <p className="bulan-berjalan">Bulan ini masih berjalan.</p>}
        {baris ? (
          <>
            <Nominal angka={[
              ['Omzet', formatRupiah(baris.omzet)],
              ['Pembelian bahan', formatRupiah(baris.hpp)],
              ['Biaya operasional', formatRupiah(baris.biaya)],
            ]} />
            <div className={baris.labaBersih < 0 ? 'hasil-bulan rugi' : 'hasil-bulan'}>
              <span><Wallet size={17} aria-hidden="true" /> {baris.labaBersih < 0 ? 'Rugi bersih' : 'Laba bersih'}</span>
              <strong>{formatRupiah(Math.abs(baris.labaBersih))}</strong>
            </div>
          </>
        ) : <p className="rekap-kosong">Belum ada laporan untuk bulan ini.</p>}
        <Link to="/" state={{ rentang: { dari, sampai } }}>Lihat laporan <ArrowRight size={16} aria-hidden="true" /></Link>
        <button className="tombol tombol-utama" onClick={() => { kirim('Buat kesimpulan'); buka(false) }}>
          <Sparkles size={17} aria-hidden="true" /> Buat kesimpulan
        </button>
      </div>
    </aside>
  )
}

function PertanyaanCepat({ kirim }) {
  return (
    <div className="pintasan-chat">
      {pintasan.map(([Ikon, label, tanya]) => (
        <button key={label} type="button" onClick={() => kirim(tanya)}>
          <Ikon size={18} aria-hidden="true" />{label}<ArrowUpRight size={15} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

function Balasan({ hasil, kirim }) {
  return (
    <div className="jawaban-chat">
      {hasil.topik && <small>{formatPeriode(hasil.periode)}{hasil.berjalan && ' · Bulan berjalan'}</small>}
      <p>{hasil.teks}</p>
      {hasil.angka?.length > 0 && <Nominal angka={hasil.angka} />}
      {hasil.saran && <p className="saran-chat"><b>Saran</b> {hasil.saran}</p>}
      {hasil.klarifikasi && <PertanyaanCepat kirim={kirim} />}
    </div>
  )
}

export default function Asisten() {
  const [sesi, simpan] = useContext(Percakapan)
  const [data, setData] = useState(bacaData)
  const [input, setInput] = useState('')
  const riwayat = useRef(null)
  const kolom = useRef(null)
  const { pesan, konteks } = sesi ?? { pesan: [], konteks: { periode: data.sekarang } }

  useLayoutEffect(() => {
    const kotak = riwayat.current
    const akhir = kotak.lastElementChild
    kotak.scrollTop = pesan.length ? akhir.offsetTop - 16 : 0
  }, [pesan.length])

  function kirim(teks) {
    const tanya = teks.trim()
    if (!tanya) return
    const terbaru = bacaData()
    const hasil = jawab(tanya, konteks, terbaru)
    setData(terbaru)
    simpan({
      pesan: [...pesan, { tanya, hasil }],
      konteks: hasil.klarifikasi || !hasil.topik ? konteks : { periode: hasil.periode, topik: hasil.topik, pos: hasil.pos },
    })
    setInput('')
  }

  function baru() {
    simpan(null)
    setData(bacaData())
    setInput('')
    kolom.current.focus()
  }

  return (
    <div className="asisten">
      <JudulHalaman judul="Asisten Keuangan AI" contoh />
      <div className="ruang-asisten">
        <Ringkasan data={data} periode={konteks.periode} kirim={kirim}
          pilih={periode => simpan({ pesan, konteks: { ...konteks, periode } })} />
        <section className="panel panel-chat" aria-label="Percakapan dengan Asisten Soto Sulthan">
          <header>
            <span className="ikon-asisten"><Sparkles size={21} aria-hidden="true" /></span>
            <h2>Asisten Soto Sulthan</h2>
            <button type="button" onClick={baru} aria-label="Percakapan baru" title="Percakapan baru">
              <MessageSquarePlus size={17} aria-hidden="true" /><span>Chat baru</span>
            </button>
          </header>
          <div className="alur-chat" role="log" aria-label="Pesan" tabIndex={0} ref={riwayat}>
            {pesan.length === 0 && (
              <div className="pembuka-chat">
                <h3>Bagaimana keuangan warung Anda?</h3>
                <p>Saya bisa membantu memeriksa laba, menelusuri pengeluaran, dan membandingkan penjualan antarbulan.</p>
                <PertanyaanCepat kirim={kirim} />
              </div>
            )}
            {pesan.map(({ tanya, hasil }, i) => (
              <div key={i} className="pasangan-chat">
                <p className="tanya-chat"><span className="sr-only">Anda. </span>{tanya}</p>
                <Balasan hasil={hasil} kirim={kirim} />
              </div>
            ))}
          </div>
          <footer>
            <form onSubmit={event => { event.preventDefault(); kirim(input) }}>
              <input ref={kolom} value={input} onChange={event => setInput(event.target.value)}
                maxLength={500} aria-label="Pertanyaan keuangan" autoComplete="off" placeholder="Tanyakan keuangan warung…" />
              <button type="submit" aria-label="Kirim pertanyaan" disabled={!input.trim()}><Send size={19} aria-hidden="true" /></button>
            </form>
            <p>Simulasi lokal · Hanya mengenali pola pertanyaan keuangan tertentu.</p>
          </footer>
        </section>
      </div>
    </div>
  )
}
