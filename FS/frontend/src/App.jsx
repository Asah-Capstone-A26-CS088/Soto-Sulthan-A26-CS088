import { Suspense, useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useRoutes } from 'react-router-dom'
import toast, { Toaster } from 'react-hot-toast'
import { keluarPemilik, periksaSesi } from './api/services'
import { BatasError } from './components/BatasError'
import { Layout } from './components/Layout'
import { Loading } from './components/States'
import { useSubmit } from './hooks/useSubmit'
import { Login } from './pages/Login'
import { pesanGoogle, tujuanLogin } from './utils/login'
import { PeriodeLaporan } from './hooks/periode'
import { routes } from './routes'

function HalamanPemilik({ akhiriSesi }) {
  const periode = useState(null)
  const halaman = useRoutes(routes)
  const { pathname } = useLocation()
  const { kirim, loading } = useSubmit(keluarPemilik, {
    sukses: akhiriSesi,
    pesanGagal: 'Gagal keluar. Periksa koneksi dan coba lagi.',
  })

  return (
    <Layout keluar={() => kirim()} sibuk={loading}>
      <BatasError key={pathname} pesan="Halaman belum bisa dimuat.">
        <Suspense fallback={<Loading teks="Memuat halaman…" />}>
          <PeriodeLaporan.Provider value={periode}>{halaman}</PeriodeLaporan.Provider>
        </Suspense>
      </BatasError>
    </Layout>
  )
}

const kunciTujuan = 'soto/tujuan-login'

function ambilTujuan() {
  try {
    const tujuan = sessionStorage.getItem(kunciTujuan)
    sessionStorage.removeItem(kunciTujuan)
    return tujuanLogin(tujuan)
  } catch {
    return '/'
  }
}

export function App() {
  const [pemilik, setPemilik] = useState(undefined)
  const { pathname, search, state } = useLocation()
  const [pesan, setPesan] = useState('')
  const [tujuan, setTujuan] = useState('/')
  const navigasi = useNavigate()
  const halamanMasuk = pathname === '/login'
  const tautanLama = pathname === '/lupa-kata-sandi' || pathname === '/reset-password'

  useEffect(() => {
    const controller = new AbortController()
    periksaSesi(controller.signal).then(
      (sesi) => {
        if (controller.signal.aborted) return
        if (sesi) setTujuan(ambilTujuan())
        setPemilik(sesi)
      },
      (error) => {
        if (controller.signal.aborted) return
        if (error.status !== 401) setPesan(error.status === 403 ? pesanGoogle('not_owner') : error.message)
        setPemilik(null)
      },
    )
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!pemilik) return
    function sesiBerakhir() {
      setPemilik(null)
      toast.error('Sesi berakhir. Silakan masuk kembali.', { id: 'sesi-berakhir' })
    }
    window.addEventListener('sesi-berakhir', sesiBerakhir)
    return () => window.removeEventListener('sesi-berakhir', sesiBerakhir)
  }, [pemilik])

  function mulaiMasuk() {
    if (!state?.tujuan) return
    try {
      sessionStorage.setItem(kunciTujuan, tujuanLogin(state.tujuan))
    } catch {
      // OAuth tetap bisa dimulai tanpa menyimpan halaman tujuan.
    }
  }

  function masukDemo(akun) {
    setTujuan(ambilTujuan())
    setPesan('')
    setPemilik(akun)
  }

  function keluar() {
    toast.dismiss()
    setPemilik(null)
    navigasi('/login', { replace: true })
  }

  function tampilkanHalaman() {
    if (pemilik === undefined) return <Loading teks="Memeriksa sesi…" />
    if (tautanLama) return <Navigate to={pemilik ? '/' : '/login'} replace />
    if (!pemilik) {
      if (!halamanMasuk) return <Navigate to="/login" replace state={{ tujuan: pathname + search }} />
      const kode = new URLSearchParams(search).get('error')
      return <Login pesan={pesanGoogle(kode) || pesan} mulaiMasuk={mulaiMasuk} saatMasuk={masukDemo} />
    }
    if (halamanMasuk) return <Navigate to={tujuan} replace />
    return <HalamanPemilik akhiriSesi={keluar} />
  }

  return (
    <>
      {tampilkanHalaman()}
      <Toaster position="top-center" toastOptions={{ duration: 3500 }} />
    </>
  )
}
