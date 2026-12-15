import { lazy } from 'react'

const Kesimpulan = lazy(() => import('./pages/Kesimpulan'))
const Beranda = lazy(() => import('./pages/Beranda'))
const FormTransaksi = lazy(() => import('./pages/FormTransaksi'))

function halamanDemo(nama) {
  return lazy(() => import('./pages/HalamanContoh').then((modul) => ({ default: modul[nama] })))
}

const Riwayat = lazy(() => import('./pages/Riwayat'))
const BahanBaku = halamanDemo('BahanBaku')
const Stok = halamanDemo('Stok')
const RiwayatAI = halamanDemo('RiwayatAI')
const Panduan = lazy(() => import('./pages/Panduan'))
const TidakDitemukan = halamanDemo('TidakDitemukan')

export const routes = [
  { path: '/', element: <Beranda /> },
  { path: '/penjualan/baru', element: <FormTransaksi key="penjualan" /> },
  { path: '/biaya/baru', element: <FormTransaksi key="biaya" biaya /> },
  { path: '/kesimpulan', element: <Kesimpulan /> },
  { path: '/riwayat', element: <Riwayat /> },
  { path: '/bahan-baku', element: <BahanBaku /> },
  { path: '/stok', element: <Stok /> },
  { path: '/riwayat-ai', element: <RiwayatAI /> },
  { path: '/panduan', element: <Panduan /> },
  { path: '*', element: <TidakDitemukan /> },
]
