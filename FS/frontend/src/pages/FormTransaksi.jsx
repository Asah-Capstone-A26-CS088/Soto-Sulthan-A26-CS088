import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Receipt, Store } from 'lucide-react'
import { RingkasanTransaksi, TanggalPengeluaran } from '../components/Pengeluaran'
import { pakaiMock, simpanBiaya, simpanPenjualan } from '../api/services'
import { FormField } from '../components/FormField'
import { InputRupiah } from '../components/InputRupiah'
import { JudulHalaman } from '../components/Shared'
import { ErrorState, TombolSibuk } from '../components/States'
import { useSubmit } from '../hooks/useSubmit'
import { tanggalHariIni } from '../utils/format'
import { rupiahKeAngka, validasiNama, validasiNominal } from '../utils/validasi'

function nilaiAwal() {
  return { tanggal: tanggalHariIni(), nama_biaya: '', nominal: '', catatan: '' }
}

export default function FormTransaksi({ biaya = false }) {
  const [versi, setVersi] = useState(0)
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: nilaiAwal(),
  })

  function simpan({ tanggal, nama_biaya, nominal, catatan }) {
    const angka = rupiahKeAngka(nominal)
    const data = { tanggal, catatan: catatan.trim() }
    return biaya
      ? simpanBiaya({ ...data, nama_biaya: nama_biaya.trim(), nominal: angka })
      : simpanPenjualan({ ...data, total_pendapatan: angka })
  }

  const { kirim, error, loading, statusBelumPasti } = useSubmit(simpan, {
    sukses: () => {
      reset(nilaiAwal())
      setVersi(n => n + 1)
    },
  })

  const Ikon = biaya ? Receipt : Store

  const formulir = (
    <section className="panel panel-form">
      <h2 className="flex items-center gap-2 mb-4"><Ikon size={20} aria-hidden="true" /> Detail transaksi</h2>
      <form noValidate onSubmit={handleSubmit(kirim)}>
        <fieldset className="form min-w-0" disabled={loading}>
          <TanggalPengeluaran control={control} />

          {biaya && (
            <FormField label="Nama biaya" error={errors.nama_biaya?.message}>
              {(atribut) => <input {...atribut} placeholder="Contoh: gas atau iuran kebersihan" required
                {...register('nama_biaya', { validate: validasiNama })} />}
            </FormField>
          )}

          <FormField label={biaya ? 'Nominal biaya' : 'Total pendapatan'} error={errors.nominal?.message}>
            {(atribut) => (
              <Controller name="nominal" control={control} rules={{ validate: validasiNominal }}
                render={({ field }) => <InputRupiah {...atribut} {...field} required />} />
            )}
          </FormField>

          <FormField label="Catatan" opsional error={errors.catatan?.message}>
            {(atribut) => <textarea {...atribut} rows={biaya ? 2 : 3} placeholder={biaya ? 'Contoh: isi ulang dua tabung' : 'Contoh: pesanan makan siang'}
              {...register('catatan')} />}
          </FormField>

          {error && <ErrorState pesan={error} cobaLagi={statusBelumPasti ? undefined : handleSubmit(kirim)} />}
          <TombolSibuk type="submit" loading={loading} teks={biaya ? 'Simpan biaya' : 'Simpan penjualan'} />
        </fieldset>
      </form>
    </section>
  )

  const jenis = biaya ? 'biaya' : 'penjualan'
  return (
    <div className={`pengeluaran ${jenis}`}>
      <JudulHalaman judul={biaya ? 'Input biaya operasional' : 'Input penjualan'} contoh={pakaiMock} />
      <div className="kolom-pengeluaran">
        {formulir}
        <RingkasanTransaksi key={versi} jenis={jenis} />
      </div>
    </div>
  )
}
