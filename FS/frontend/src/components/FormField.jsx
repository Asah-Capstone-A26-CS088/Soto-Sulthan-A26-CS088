import { useId } from 'react'

export function FormField({ label, bantuan, error, opsional, children }) {
  const id = useId()
  const idBantuan = bantuan ? `${id}-bantuan` : undefined
  const idError = error ? `${id}-error` : undefined
  const deskripsi = [idBantuan, idError].filter(Boolean).join(' ')

  return (
    <div className="bidang">
      <label htmlFor={id}>{label}{opsional && <span className="opsional">Opsional</span>}</label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': deskripsi || undefined })}
      {bantuan && <p id={idBantuan} className="bantuan-bidang">{bantuan}</p>}
      {error && <p id={idError} className="pesan-bidang" role="alert">{error}</p>}
    </div>
  )
}
