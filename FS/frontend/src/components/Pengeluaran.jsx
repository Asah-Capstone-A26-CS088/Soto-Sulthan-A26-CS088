import { useCallback } from 'react'
import { ArrowRight, Brush, CalendarDays, Droplets, Flame, Receipt, ShoppingBag, ShoppingBasket, Store, Users, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useController } from 'react-hook-form'
import { FormField } from './FormField'
import { validasiTanggal } from '../utils/validasi'
import { getRingkasan, getRiwayat, pakaiMock } from '../api/services'
import { useFetch } from '../hooks/useFetch'
import { formatAngka, formatPeriode, formatRupiah, formatTanggal, tanggalHariIni } from '../utils/format'
import { bulanTerakhir, pembelianBulan, trenTransaksi } from '../utils/pengeluaran'
import { ErrorState, Loading } from './States'
import './Pengeluaran.css'

const bulanPendek = new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'Asia/Jakarta' })
const hariBulan = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' })

export function TanggalPengeluaran({ control }) {
  const { field, fieldState } = useController({
    name: 'tanggal', control, rules: { validate: nilai => validasiTanggal(nilai) },
  })
  return (
    <FormField label="Tanggal" error={fieldState.error?.message}>
      {atribut => (
        <div className="tanggal-pengeluaran">
          <input {...atribut} {...field} type="date" max={tanggalHariIni()} required />
          <span aria-hidden="true">
            {field.value ? Number(field.value.slice(-2)) + ' ' + formatPeriode(field.value.slice(0, 7)) : 'Pilih tanggal'}
            <CalendarDays size={19} />
          </span>
        </div>
      )}
    </FormField>
  )
}

function Total({ judul, periode, nilai, children }) {
  return (
    <section className="total-pengeluaran">
      <div aria-live="polite">
        <h2>{judul}</h2>
        <strong>{nilai === null ? 'Belum ada data' : formatRupiah(nilai)}</strong>
        <p>{formatPeriode(periode)}</p>
      </div>
      {children}
    </section>
  )
}

function GrafikTransaksi({ tren, judul }) {
  const maks = Math.max(1, ...tren.map(item => item.nominal ?? 0))
  return (
    <ul className="grafik-transaksi" aria-label={judul + ' enam bulan terakhir'}>
      {tren.map(({ periode, nominal }) => {
        const keterangan = formatPeriode(periode) + ' · ' + (nominal === null ? 'Belum ada data' : formatRupiah(nominal))
        return (
          <li key={periode} title={keterangan}>
            <span className="sr-only">{keterangan}</span>
            <i aria-hidden="true" style={{ height: nominal === null ? 0 : Math.max(2, nominal / maks * 66) }} />
            <span aria-hidden="true">{bulanPendek.format(new Date(periode + '-01'))}</span>
          </li>
        )
      })}
    </ul>
  )
}

function ikonTransaksi(item) {
  if (!item.tanggal) return CalendarDays
  if (item.jenis === 'penjualan') return /pesanan/i.test(item.catatan) ? ShoppingBag : Store
  const { nama } = item
  if (/\bgas\b/i.test(nama)) return Flame
  if (/listrik/i.test(nama)) return Zap
  if (/\bair\b/i.test(nama)) return Droplets
  if (/gaji/i.test(nama)) return Users
  if (/kebersihan/i.test(nama)) return Brush
  return Receipt
}

async function muatTransaksi({ signal }, jenis) {
  // Riwayat rinci hanya tersedia dalam mode contoh.
  const [ringkasan, riwayat] = await Promise.all([
    getRingkasan({ signal }),
    pakaiMock ? getRiwayat({ signal, jenis }) : null,
  ])
  const tren = trenTransaksi(ringkasan, tanggalHariIni().slice(0, 7), jenis)
  const daftar = riwayat ? riwayat.slice(0, 5) : tren.slice().reverse()
    .filter(item => item.nominal !== null)
    .map(item => ({ id: item.periode, nama: formatPeriode(item.periode), nominal: item.nominal }))
  return { tren, daftar }
}

export function RingkasanTransaksi({ jenis }) {
  const muat = useCallback(opsi => muatTransaksi(opsi, jenis), [jenis])
  const { data, loading, error, cobaLagi } = useFetch(muat)
  if (loading) return <Loading />
  if (error) return <ErrorState pesan={error} cobaLagi={cobaLagi} />
  const { tren, daftar } = data
  const bulanIni = tren.at(-1)
  const penjualan = jenis === 'penjualan'
  const judul = penjualan ? 'Penjualan' : 'Biaya'

  return (
    <div className="ringkasan-pengeluaran">
      <Total judul={penjualan ? 'Total penjualan' : 'Total biaya operasional'} periode={bulanIni.periode} nilai={bulanIni.nominal}>
        <GrafikTransaksi tren={tren} judul={judul} />
      </Total>
      <section className="panel rincian-pengeluaran">
        <div className="judul-rincian">
          <h2>{judul} {pakaiMock ? 'terbaru' : 'per bulan'}</h2>
          <Link to={pakaiMock ? '/riwayat?jenis=' + jenis : '/'}>
            {pakaiMock ? 'Lihat riwayat' : 'Lihat laporan'} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {!daftar.length && <p className="pengeluaran-kosong">Belum ada {jenis} tercatat.</p>}
        <ul className="daftar-terbaru">
          {daftar.map(item => {
            const nama = penjualan ? item.catatan?.trim() || item.nama : item.nama
            const Ikon = ikonTransaksi(item)
            return (
              <li key={item.id}>
                <span><Ikon size={19} aria-hidden="true" /></span>
                <div><b title={nama}>{nama}</b>{item.tanggal && <small>{formatTanggal(item.tanggal)}</small>}</div>
                <strong>{formatRupiah(item.nominal)}</strong>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

export function RingkasanPembelian({ status, periode, pilihPeriode }) {
  if (status.loading) return <Loading />
  if (status.error) return <ErrorState pesan={status.error} cobaLagi={status.cobaLagi} />
  const { baris, total } = pembelianBulan(status.data, periode)
  const bulan = new Set(bulanTerakhir(tanggalHariIni().slice(0, 7), 12))
  status.data.forEach(item => bulan.add(item.tanggal.slice(0, 7)))

  return (
    <div className="ringkasan-pengeluaran">
      <Total judul="Total pembelian" periode={periode} nilai={total}>
        <span className="ikon-pembelian"><ShoppingBasket size={27} aria-hidden="true" /></span>
      </Total>
      <section className="panel rincian-pengeluaran rincian-pembelian">
        <div className="judul-rincian">
          <h2>Daftar pembelian</h2>
          <label>
            <CalendarDays size={16} aria-hidden="true" />
            <select aria-label="Bulan pembelian" value={periode} onChange={event => pilihPeriode(event.target.value)}>
              {[...bulan].sort().reverse().map(item => (
                <option value={item} key={item}>{bulanPendek.format(new Date(item + '-01'))} {item.slice(0, 4)}</option>
              ))}
            </select>
          </label>
        </div>
        {!baris.length ? <p className="pengeluaran-kosong">Belum ada pembelian pada bulan ini.</p> : (
          <div className="tabel-gulir" tabIndex={0} role="region" aria-label="Tabel pembelian">
            <table className="tabel">
              <thead><tr><th>Tanggal</th><th>Bahan</th><th>Jumlah</th><th>Harga total</th></tr></thead>
              <tbody>{baris.map(item => (
                <tr key={item.id}>
                  <td>{hariBulan.format(new Date(item.tanggal))}</td><th scope="row">{item.nama_bahan}</th>
                  <td>{formatAngka(item.jumlah)} {item.satuan}</td><td>{formatRupiah(item.harga)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
