import { Receipt, TrendingUp, TrendingDown, ShoppingBasket, Wallet, Minus } from 'lucide-react'
import { formatRupiah as rp, formatAngka as num } from '../utils/format'
export function KartuRingkasan({ angka: m }) {
  const neg = m.laba < 0
  return (
    <div className="metrics">
      {[
        ['Omzet', m.omzet, Wallet, 'sales', 'Total penjualan'],
        ['Bahan baku', m.hpp, ShoppingBasket, 'raw', 'Total pembelian'],
        ['Biaya operasional', m.biaya, Receipt, 'ops', 'Di luar bahan baku'],
        [
          m.status,
          Math.abs(m.laba),
          neg ? TrendingDown : m.laba ? TrendingUp : Minus,
          neg ? 'loss' : m.laba ? 'profit' : 'flat',
          m.margin === null ? 'Margin laba —' : 'Margin laba ' + num(m.margin) + '%',
        ],
      ].map(([label, val, I, style, caption]) => (
        <div key={label} className={'panel metric ' + style}>
          <h3>
            <i>
              <I size={18} />
            </i>
            {label}
          </h3>
          <strong>{rp(val)}</strong>
          <p>{caption}</p>
        </div>
      ))}
    </div>
  )
}
