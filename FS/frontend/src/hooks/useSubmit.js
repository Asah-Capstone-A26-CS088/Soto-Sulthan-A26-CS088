import { useRef, useState } from 'react'
import toast from 'react-hot-toast'

export function useSubmit(aksi, { sukses, pesanGagal, toastHasil = true } = {}) {
  const mengirim = useRef(false)
  const [status, setStatus] = useState({ loading: false, error: null })

  async function kirim(body) {
    if (mengirim.current) return
    mengirim.current = true
    setStatus({ loading: true, error: null })

    try {
      const hasil = await aksi(body)
      sukses?.(hasil)
      if (toastHasil && hasil?.message) toast.success(hasil.message)
      setStatus({ loading: false, error: null })
    } catch (error) {
      const pesan = pesanGagal || error.message || 'Permintaan gagal. Silakan coba lagi.'
      setStatus({ loading: false, error: pesan, statusBelumPasti: error.statusBelumPasti })
      if (toastHasil) toast.error(pesan)
    } finally {
      mengirim.current = false
    }
  }

  return { ...status, kirim }
}
