import { useState } from 'react'
import { ChartNoAxesCombined } from 'lucide-react'
import { AreaChart, Area, ResponsiveContainer, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
import { formatAngka as num, formatRupiah as rp, formatTanggal, formatPeriode } from '../utils/format'
function Hint({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="hint">
      <b>{row.label}</b>
      <p>Omzet · {rp(row.omzet)}</p>
      <p>Pengeluaran · {rp(row.keluar)}</p>
      <b>
        {row.laba < 0 ? 'Rugi' : 'Laba'} · {rp(Math.abs(row.laba))}
      </b>
    </div>
  )
}

export function Grafik({ baris: rows, harian }) {
  const [view, setView] = useState(false)
  const slice = rows.map(r => ({ ...r, label: harian ? formatTanggal(r.periode) : formatPeriode(r.periode) }))
  const short = d =>
    harian ? formatTanggal(d).replace(/ \d{4}$/, '') : formatPeriode(d).slice(0, 3) + ' ' + d.slice(2, 4)
  const lines = view
    ? [['laba', '#276449', 'Laba bersih']]
    : [
        ['omzet', '#276449', 'Omzet'],
        ['keluar', '#d78036', 'Pengeluaran'],
      ]
  return (
    <div className="panel trend">
      <div className="row">
        <h2>
          <ChartNoAxesCombined size={20} />
          Tren keuangan
        </h2>
        <div className="tabs">
          <button type="button" aria-pressed={!view} onClick={() => setView(false)}>
            Arus kas
          </button>
          <button type="button" aria-pressed={view} onClick={() => setView(true)}>
            Laba
          </button>
        </div>
      </div>
      <div className="keys">
        {lines.map(([key, col, label]) => (
          <span key={key}>
            <i style={{ background: col }} />
            {label}
          </span>
        ))}
      </div>
      <div className="plot">
        <ResponsiveContainer height="100%" width="100%" minWidth={0}>
          <AreaChart data={slice} accessibilityLayer margin={{ left: 0, right: 22, top: 9, bottom: 0 }}>
            <defs>
              {lines.map(([key, col]) => (
                <linearGradient id={key} key={key} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={col} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={col} stopOpacity={0.01} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="#dddcd1" strokeDasharray="3 4" />
            <XAxis
              dataKey="periode"
              tickFormatter={short}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              tick={{ fontSize: 11, fill: '#596359' }}
              minTickGap={20}
              interval="preserveStartEnd"
            />
            <YAxis
              width={56}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: '#596359' }}
              tickFormatter={v =>
                Math.abs(v) >= 1000000 ? num(v / 1000000) + ' jt' : v ? num(v / 1000) + ' rb' : '0'
              }
            />
            <Tooltip content={<Hint />} cursor={{ stroke: '#9ba89e' }} />
            {lines.map(([key, col]) => (
              <Area
                key={key}
                dataKey={key}
                type="monotone"
                stroke={col}
                strokeWidth={2.7}
                dot={rows.length < 18 ? { r: 3, fill: col, stroke: '#fffdf8', strokeWidth: 1.2 } : false}
                fill={'url(#' + key + ')'}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
