import { Lightbulb, Minus, ReceiptText, Sparkles, TrendingDown, TrendingUp } from 'lucide-react'
import { HalamanPeriode } from '../components/HalamanPeriode'
import { formatAngka, formatRupiah } from '../utils/format'
import { periode } from '../utils/formatPeriode'

function Komposisi({ porsi }) {
  return (
    <div className="ai-komposisi">
      <h3>Komposisi pengeluaran</h3>
      {porsi === null ? <p>Belum ada pengeluaran pada periode ini.</p> : (
        <div className="ai-grafik">
          <div className="ai-donat" aria-hidden="true" style={{ '--porsi': porsi + '%' }} />
          <dl>
            <div><dt>Bahan baku</dt><dd>{formatAngka(porsi)}%</dd></div>
            <div><dt>Operasional</dt><dd>{formatAngka(100 - porsi)}%</dd></div>
          </dl>
        </div>
      )}
    </div>
  )
}

function nominal(nilai) {
  return (nilai < 0 ? '− ' : '') + formatRupiah(Math.abs(nilai))
}

function Hasil({ data, rentang }) {
  const { angka, judul, teks, saran, info } = data
  const { omzet, hpp, kotor, biaya, laba, margin, status, porsiBahan } = angka
  const Ikon = laba < 0 ? TrendingDown : laba > 0 ? TrendingUp : Minus
  const kondisi = laba < 0 ? 'rugi' : laba > 0 ? 'untung' : 'impas'

  return (
    <div className="ai-hasil" data-kondisi={kondisi}>
      <div className="ai-utama">
        <section className="panel ai-status">
          <div>
            <h2><Ikon size={21} aria-hidden="true" />{status}</h2>
            <strong>{formatRupiah(Math.abs(laba))}</strong>
            <span>{periode(rentang)}</span>
          </div>
          <div className="ai-margin">Margin laba
            <strong>{margin === null ? '—' : formatAngka(margin) + '%'}</strong>
          </div>
        </section>
        <section className="panel ai-narasi">
          <h2><Sparkles size={21} aria-hidden="true" />{judul || 'Ringkasan periode'}</h2>
          {info && <small>{info}</small>}
          <p>{teks}</p>
          <div className="ai-saran">
            <h3><Lightbulb size={19} aria-hidden="true" />Saran untuk pemilik</h3>
            <p>{saran}</p>
          </div>
        </section>
      </div>
      <section className="panel ai-rincian">
        <h2><ReceiptText size={21} aria-hidden="true" />Rincian keuangan</h2>
        <dl>
          <div><dt>Total penjualan</dt><dd>{nominal(omzet)}</dd></div>
          <div><dt>Pembelian bahan baku</dt><dd>{nominal(-hpp)}</dd></div>
          <div><dt>Laba kotor</dt><dd>{nominal(kotor)}</dd></div>
          <div><dt>Biaya operasional</dt><dd>{nominal(-biaya)}</dd></div>
          <div className="ai-total"><dt>{status}</dt><dd>{formatRupiah(Math.abs(laba))}</dd></div>
        </dl>
        <Komposisi porsi={porsiBahan} />
      </section>
    </div>
  )
}

export default function Kesimpulan() {
  return (
    <HalamanPeriode ai>
      {(data, rentang) => <Hasil data={data} rentang={rentang} />}
    </HalamanPeriode>
  )
}
