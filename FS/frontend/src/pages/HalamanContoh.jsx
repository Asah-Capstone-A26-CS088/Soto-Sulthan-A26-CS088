import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { ArrowRight, ShoppingBasket } from 'lucide-react'
import { Link } from 'react-router-dom'
import { RingkasanPembelian, TanggalPengeluaran } from '../components/Pengeluaran'
import { getPembelian, getRiwayatAI, getStok, simpanPembelian } from '../api/services'
import { FormField } from '../components/FormField'
import { InputRupiah } from '../components/InputRupiah'
import { JudulHalaman } from '../components/Shared'
import { EmptyState, ErrorState, Loading, TombolSibuk } from '../components/States'
import { useFetch } from '../hooks/useFetch'
import { useSubmit } from '../hooks/useSubmit'
import { formatTanggal, tanggalHariIni } from '../utils/format'
import { rupiahKeAngka, validasiNama, validasiNominal } from '../utils/validasi'

function DataHalaman({ status, kosong, children }) {
  if (status.loading) return <Loading />
  if (status.error) return <ErrorState pesan={status.error} cobaLagi={status.cobaLagi} />
  if (!status.data?.length) return <EmptyState judul={kosong} />
  return children(status.data)
}

function nilaiPembelian() {
  return { tanggal: tanggalHariIni(), nama_bahan: '', jumlah: '', satuan: 'kg', harga: '' }
}

function FormPembelian({ setelahSimpan }) {
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: nilaiPembelian(),
  })
  const { error, loading, kirim } = useSubmit((data) => simpanPembelian({
    ...data, nama_bahan: data.nama_bahan.trim(), harga: rupiahKeAngka(data.harga), jumlah: Number(data.jumlah),
  }), {
    sukses: ({ data }) => { reset(nilaiPembelian()); setelahSimpan(data.tanggal.slice(0, 7)) },
  })

  return (
    <section className="panel panel-form">
      <h2><ShoppingBasket size={21} aria-hidden="true" /> Catat pembelian</h2>
      <form onSubmit={handleSubmit(kirim)} noValidate>
        <fieldset className="form min-w-0" disabled={loading}>
          <TanggalPengeluaran control={control} />
          <FormField label="Nama bahan" error={errors.nama_bahan?.message}>
            {(atribut) => <input {...atribut} placeholder="Contoh: ayam potong" required
              {...register('nama_bahan', { validate: validasiNama })} />}
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Jumlah" error={errors.jumlah?.message}>
              {(atribut) => <input {...atribut} type="number" step="any" inputMode="decimal" required
                {...register('jumlah', { validate: (nilai) => (Number.isFinite(Number(nilai)) && Number(nilai) > 0) || 'Jumlah harus lebih dari 0.' })} />}
            </FormField>
            <FormField label="Satuan">
              {(atribut) => (
                <select {...atribut} {...register('satuan')}>
                  <option>kg</option><option>gram</option><option>liter</option>
                  <option>bungkus</option><option>buah</option>
                </select>
              )}
            </FormField>
          </div>
          <FormField label="Harga total" error={errors.harga?.message}>
            {(atribut) => <Controller name="harga" control={control} rules={{ validate: validasiNominal }}
              render={({ field }) => <InputRupiah {...atribut} {...field} required />} />}
          </FormField>
          {error && <ErrorState pesan={error} cobaLagi={handleSubmit(kirim)} />}
          <TombolSibuk type="submit" loading={loading} teks="Simpan pembelian" />
          <p className="bantuan-bidang">Pembelian menambah stok di browser ini. <Link className="underline font-semibold" to="/stok">Lihat stok</Link></p>
        </fieldset>
      </form>
    </section>
  )
}

export function BahanBaku() {
  const status = useFetch(getPembelian)
  const [periode, pilihPeriode] = useState(() => tanggalHariIni().slice(0, 7))
  return (
    <div className="pengeluaran pembelian">
      <JudulHalaman judul="Pembelian bahan baku" contoh />
      <div className="kolom-pengeluaran">
        <FormPembelian setelahSimpan={bulan => { pilihPeriode(bulan); status.cobaLagi() }} />
        <RingkasanPembelian status={status} periode={periode} pilihPeriode={pilihPeriode} />
      </div>
    </div>
  )
}

export function Stok() {
  const status = useFetch(getStok)
  return (
    <>
      <JudulHalaman judul="Stok bahan" contoh deskripsi="Stok contoh dan pembelian yang tersimpan di browser ini." />
      <DataHalaman status={status} kosong="Belum ada data stok">
        {(data) => (
          <section className="panel">
            <div className="tabel-gulir" tabIndex={0} role="region" aria-label="Tabel stok bahan">
              <table className="tabel tabel-stok">
                <thead><tr><th>Bahan</th><th>Tersisa</th><th>Minimum</th><th>Status</th></tr></thead>
                <tbody>{data.map((item) => {
                  const menipis = item.minimum != null && item.jumlah < item.minimum
                  return (
                    <tr key={JSON.stringify([item.nama, item.satuan])} className={menipis ? 'stok-rendah' : undefined}>
                      <th scope="row">{item.nama}</th><td>{item.jumlah.toLocaleString('id-ID', { maximumFractionDigits: 12 })} {item.satuan}</td>
                      <td>{item.minimum == null ? '—' : item.minimum + ' ' + item.satuan}</td><td>{item.minimum == null ? 'Tanpa batas minimum' : menipis ? 'Menipis' : 'Cukup'}</td>
                    </tr>
                  )
                })}</tbody>
              </table>
            </div>
          </section>
        )}
      </DataHalaman>
    </>
  )
}

export function RiwayatAI() {
  const status = useFetch(getRiwayatAI)
  return (
    <>
      <JudulHalaman judul="Riwayat kesimpulan AI" contoh />
      <DataHalaman status={status} kosong="Belum ada riwayat kesimpulan">
        {(data) => (
          <div className="susun-laporan">
            {data.map((item) => (
              <details className="panel riwayat-ai" key={item.id}>
                <summary><strong>{formatTanggal(item.tanggal)}</strong><span>{formatTanggal(item.dari)} – {formatTanggal(item.sampai)}</span></summary>
                <p className="whitespace-pre-wrap break-words">{item.kesimpulan}</p>
              </details>
            ))}
          </div>
        )}
      </DataHalaman>
    </>
  )
}

export function TidakDitemukan() {
  return (
    <>
      <JudulHalaman judul="Halaman tidak ditemukan" deskripsi="Periksa alamat atau kembali ke laporan." />
      <Link to="/" className="tombol tombol-utama">Kembali ke laporan <ArrowRight size={17} aria-hidden="true" /></Link>
    </>
  )
}
