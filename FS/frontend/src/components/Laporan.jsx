import { lazy, Suspense, useState } from 'react'
import { CalendarDays, ChartPie, ChevronLeft, ChevronRight, Download, List } from 'lucide-react'
import { formatAngka as num, formatRupiah as rp, formatTanggal, formatPeriode } from '../utils/format'
import { periode } from '../utils/formatPeriode'
import { csvLaporan, kolomAngka, nilaiBaris } from '../utils/laporan'
import { BatasError } from './BatasError'
import { KartuRingkasan } from './KartuRingkasan'
import { Loading } from './States'
const Grafik = lazy(() => import('./Grafik').then(modul => ({ default: modul.Grafik })))
function Komposisi({ angka: m }) {
  return (
    <div className="panel split">
      <h2>
        <ChartPie size={20} />
        Komposisi pengeluaran
      </h2>
      {m.porsiBahan === null ? (
        <p className="teks-redup mt-4">Belum ada pengeluaran pada periode ini.</p>
      ) : (
        <>
          <div className="donut" style={{ '--share': m.porsiBahan + '%' }}>
            <div>
              <small>Total biaya</small>
              <b>{rp(m.keluar)}</b>
            </div>
          </div>
          {[
            ['Bahan baku', m.hpp, m.porsiBahan],
            ['Operasional', m.biaya, 100 - m.porsiBahan],
          ].map(([label, value, pct]) => (
            <div className="cost" key={label}>
              <i />
              {label}
              <b>{rp(value)}</b>
              <span>{num(pct)}%</span>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
function Rincian({ data, rentang }) {
  const { baris: rows, harian } = data
  const label = harian ? formatTanggal : formatPeriode
  const [page, paginate] = useState(0)
  const all = [...rows].reverse(),
    end = Math.min(page * 5 + 5, rows.length)
  const cols = [harian ? 'Tanggal' : 'Bulan', ...kolomAngka]
  const file = csvLaporan(data)
  return (
    <section className="panel detail">
      <div className="row">
        <h2>
          <List size={20} />
          Rincian {harian ? 'harian' : 'bulanan'}
        </h2>
        <a
          download={'Laporan-Sulthan-' + rentang.dari + '-' + rentang.sampai + '.csv'}
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(file)}
        >
          <Download size={16} />
          Unduh CSV
        </a>
      </div>
      <div className="mini">
        {all.slice(page * 5, end).map(r => (
          <details key={r.periode}>
            <summary>
              <span>{label(r.periode)}</span>
              <strong className={r.laba < 0 ? 'red' : ''}>
                {r.laba < 0 ? 'Rugi ' : r.laba === 0 ? 'Impas ' : 'Laba '}
                {rp(Math.abs(r.laba))}
              </strong>
              <ChevronRight size={15} />
            </summary>
            {nilaiBaris(r)
              .slice(0, 4)
              .map((v, i) => (
                <div key={i}>
                  <span>{cols[i + 1]}</span>
                  <b>
                    {v < 0 ? '− ' : ''}
                    {rp(Math.abs(v))}
                  </b>
                </div>
              ))}
          </details>
        ))}
      </div>
      <div className="tablewrap" tabIndex={0} role="region" aria-label="Rincian laporan">
        <table>
          <thead>
            <tr>
              {cols.map(c => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {all.slice(page * 5, end).map(r => (
              <tr key={r.periode}>
                <td>{label(r.periode)}</td>
                {nilaiBaris(r).map((v, i) => (
                  <td className={v < 0 ? 'red' : ''} key={i}>
                    {v < 0 ? '− ' : ''}
                    {rp(Math.abs(v))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row pages">
        <span>
          {page * 5 + 1}–{end} dari {rows.length} {harian ? 'hari' : 'bulan'}
        </span>
        <div>
          <button aria-label="Sebelumnya" disabled={!page} onClick={() => paginate(page - 1)}>
            <ChevronLeft size={18} />
          </button>
          <button aria-label="Berikutnya" disabled={end >= rows.length} onClick={() => paginate(page + 1)}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  )
}

export function Laporan({ data, rentang }) {
  const { baris, angka, harian } = data
  return (
    <>
      <div className="period">
        <CalendarDays size={17} />
        {periode(rentang)}
      </div>
      <KartuRingkasan angka={angka} />
      <div className="boards">
        <BatasError pesan="Grafik belum bisa dimuat.">
          <Suspense fallback={<Loading teks="Memuat grafik…" />}>
            <Grafik baris={baris} harian={harian} />
          </Suspense>
        </BatasError>
        <Komposisi angka={angka} />
      </div>
      <Rincian data={data} rentang={rentang} />
    </>
  )
}
