import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || 'http://localhost:3000',
  timeout: 10_000,
  withCredentials: true,
})

api.interceptors.response.use((respons) => respons, (error) => {
  if (axios.isCancel(error)) return Promise.reject(error)

  const status = error.response?.status
  if (error.config?.url?.startsWith('/api/auth/')) {
    let pesan = 'Layanan akun belum tersedia. Coba lagi nanti.'
    if (status === 401) pesan = 'Sesi telah berakhir. Silakan masuk kembali.'
    if (status === 403) pesan = 'Akun ini tidak memiliki akses.'
    if (status === 429) pesan = 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
    return Promise.reject(Object.assign(new Error(pesan), { status }))
  }

  if (status === 401 || status === 403) {
    window.dispatchEvent(new Event('sesi-berakhir'))
    return Promise.reject(new Error('Silakan masuk kembali.'))
  }

  let pesan = 'Permintaan gagal. Silakan coba lagi.'
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    pesan = 'Server terlalu lama merespons. Silakan coba lagi.'
  } else if (!error.response) {
    pesan = 'Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.'
  } else if (error.response.status === 400) {
    pesan = error.response.data?.error || 'Periksa kembali data yang diisi.'
  } else if (error.response.status >= 500) {
    pesan = 'Server sedang bermasalah. Silakan coba lagi.'
  }
  const statusBelumPasti = error.config?.method === 'post'
    && (!error.response || error.response.status >= 500)

  if (statusBelumPasti) {
    const pesanSimpan = new Error('Status penyimpanan belum diketahui. Periksa laporan sebelum mengirim ulang.')
    pesanSimpan.statusBelumPasti = true
    return Promise.reject(pesanSimpan)
  }
  return Promise.reject(new Error(pesan))
})

export default api
