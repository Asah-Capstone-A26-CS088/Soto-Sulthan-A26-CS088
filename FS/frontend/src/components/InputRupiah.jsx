import { forwardRef } from 'react'
import { formatAngka } from '../utils/format'
import { rupiahKeAngka } from '../utils/validasi'

function tampilkan(event, sebelumnya) {
  const nilai = event.target.value
  const { data, inputType } = event.nativeEvent
  // Rapikan separator lama saat satu digit diubah. Tempelan harus memakai format rupiah yang utuh.
  const ubahDigit = /^\d$/.test(data ?? '') || inputType?.startsWith('delete')
  const angka = ubahDigit && sebelumnya?.includes('.') && Number.isSafeInteger(rupiahKeAngka(sebelumnya)) && /^[\d.]+$/.test(nilai)
    ? rupiahKeAngka(nilai.replaceAll('.', ''))
    : rupiahKeAngka(nilai)
  return Number.isSafeInteger(angka) ? formatAngka(angka) : nilai
}

export const InputRupiah = forwardRef(function InputRupiah({ onChange, value, ...props }, ref) {
  return (
    <div className="input-rupiah">
      <span aria-hidden="true">Rp</span>
      <input {...props} ref={ref} type="text" inputMode="numeric" autoComplete="off"
        placeholder="0" value={value ?? ''} onChange={(event) => onChange(tampilkan(event, value))} />
    </div>
  )
})
