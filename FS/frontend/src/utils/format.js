const angka = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
const tanggal = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta',
})
const tanggalIso = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Jakarta',
})
const bulan = new Intl.DateTimeFormat('id-ID', {
  month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
})

export function tanggalHariIni(sekarang = new Date()) {
  const bagian = Object.fromEntries(tanggalIso.formatToParts(sekarang)
    .map(({ type, value }) => [type, value]))
  return [bagian.year, bagian.month, bagian.day].join('-')
}

export function formatRupiah(nilai) {
  return Number.isFinite(nilai) ? `Rp ${angka.format(nilai)}` : '—'
}

export function formatAngka(nilai) {
  return Number.isFinite(nilai) ? angka.format(nilai) : '—'
}

export function formatTanggal(nilai) {
  if (!nilai) return '—'
  const waktu = new Date(nilai)
  return Number.isNaN(waktu.getTime()) ? '—' : tanggal.format(waktu)
}

export function formatPeriode(periode) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periode ?? '')) return periode || 'Tanpa periode'
  return bulan.format(new Date(`${periode}-01T00:00:00+07:00`))
}
