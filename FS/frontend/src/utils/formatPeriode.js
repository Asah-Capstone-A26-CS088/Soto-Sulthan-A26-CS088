import { formatTanggal } from './format.js'
const tanggal = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' })

export function periode({ dari, sampai }) {
  if (dari === sampai) return tanggal.format(new Date(dari))
  if (dari.slice(0, 7) === sampai.slice(0, 7)) {
    return Number(dari.slice(-2)) + ' – ' + tanggal.format(new Date(sampai))
  }
  return formatTanggal(dari) + ' – ' + formatTanggal(sampai)
}
