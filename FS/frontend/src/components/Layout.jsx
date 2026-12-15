import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  BookOpen, CirclePlus, History, LayoutDashboard, LogOut, Menu, Package,
  Receipt, ShoppingBasket, Soup, Sparkles, X,
} from 'lucide-react'
import { pakaiMock } from '../api/services'

const halamanUtama = [
  { ke: '/', nama: 'Laporan', singkat: 'Laporan', Ikon: LayoutDashboard },
  { ke: '/penjualan/baru', nama: 'Input penjualan', singkat: 'Penjualan', Ikon: CirclePlus },
  { ke: '/biaya/baru', nama: 'Input biaya', singkat: 'Biaya', Ikon: Receipt },
  { ke: '/kesimpulan', nama: 'Analisis AI', Ikon: Sparkles },
]

const halamanLain = [
  { ke: '/riwayat', nama: 'Riwayat transaksi', Ikon: History },
  { ke: '/bahan-baku', nama: 'Bahan baku', Ikon: ShoppingBasket },
  { ke: '/stok', nama: 'Stok', Ikon: Package },
  { ke: '/riwayat-ai', nama: 'Riwayat AI', Ikon: History },
  { ke: '/panduan', nama: 'Panduan', Ikon: BookOpen },
]

export function Merek({ login = false }) {
  const isi = (
    <>
      <span className="merek-ikon"><Soup size={23} aria-hidden="true" /></span>
      <span>Soto Ayam <strong>Sulthan</strong></span>
    </>
  )
  return login ? <div className="merek">{isi}</div> : <Link to="/" className="merek">{isi}</Link>
}

function TombolKeluar({ keluar, sibuk }) {
  return (
    <button type="button" className="tautan-nav w-full" onClick={keluar} disabled={sibuk}>
      <LogOut size={18} aria-hidden="true" />
      {sibuk ? 'Sedang keluar…' : 'Keluar'}
    </button>
  )
}

function Tautan({ item, ringkas = false, onClick }) {
  return (
    <NavLink to={item.ke} end={item.ke === '/'} className="tautan-nav" onClick={onClick}>
      <item.Ikon size={18} strokeWidth={1.9} aria-hidden="true" />
      <span>{ringkas ? item.singkat : item.nama}</span>
    </NavLink>
  )
}

export function Layout({ children, keluar, sibuk }) {
  const [menu, setMenu] = useState(false)
  const tombolMenu = useRef(null)
  const judulMenu = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => {
    setMenu(false)
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    if (menu) judulMenu.current?.focus()
  }, [menu])

  function tutupMenu() {
    setMenu(false)
    tombolMenu.current?.focus()
  }

  return (
    <div className="kerangka" onKeyDown={(event) => {
      if (event.key === 'Escape' && menu) tutupMenu()
    }}>
      <a className="lompat" href="#konten">Lewati ke konten</a>
      <aside className="sidebar">
        <Merek />
        <nav aria-label="Utama" className="sidebar-nav">
          <div>{halamanUtama.map((item) => <Tautan key={item.ke} item={item} />)}</div>
          <div>{halamanLain.map((item) => <Tautan key={item.ke} item={item} />)}</div>
        </nav>
        <TombolKeluar keluar={keluar} sibuk={sibuk} />
        {pakaiMock && <span className="mode-sidebar"><i /> Mode contoh</span>}
      </aside>

      <header className="header-hp"><Merek /></header>
      <main id="konten" className="konten" tabIndex={-1}>
        {children}
      </main>

      {menu && (
        <div className="menu-lapis">
          <button className="menu-latar" aria-label="Tutup menu" onClick={tutupMenu} tabIndex={-1} />
          <nav id="menu-hp" className="menu-hp" aria-label="Halaman lainnya">
            <div className="flex items-center justify-between">
              <h2 tabIndex={-1} ref={judulMenu}>Menu</h2>
              <button className="tombol-ikon" onClick={tutupMenu} aria-label="Tutup menu"><X size={19} /></button>
            </div>
            {[halamanUtama[3], ...halamanLain].map((item) => <Tautan key={item.ke} item={item} onClick={() => setMenu(false)} />)}
            <TombolKeluar keluar={keluar} sibuk={sibuk} />
          </nav>
        </div>
      )}

      <nav className="nav-bawah" aria-label="Navigasi HP">
        {halamanUtama.slice(0, 3).map((item) => <Tautan key={item.ke} item={item} ringkas onClick={() => setMenu(false)} />)}
        <button className="tautan-nav" ref={tombolMenu} aria-expanded={menu}
          aria-controls={menu ? 'menu-hp' : undefined} onClick={() => menu ? tutupMenu() : setMenu(true)}>
          <Menu size={19} aria-hidden="true" /><span>Menu</span>
        </button>
      </nav>
    </div>
  )
}
