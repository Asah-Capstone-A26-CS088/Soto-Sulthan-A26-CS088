import { formatAngka, formatPeriode, formatRupiah, tanggalHariIni } from './format.js'
import { geserBulan } from './kalender.js'
import { buatLaporan } from './ringkasanMapper.js'

const tolak = 'Maaf, saya hanya dapat membantu pertanyaan seputar keuangan Soto Ayam Sulthan. Anda bisa menanyakan penjualan, pengeluaran, keuntungan, atau kerugian warung.'
const klarifikasi = 'Saya bisa membaca rekap bulanan dan jenis biaya operasional. Coba pilih pertanyaan di bawah atau sebutkan bulan dan angka yang ingin Anda periksa.'
const bulan = 'januari februari maret april mei juni juli agustus september oktober november desember'.split(' ')
const normal = teks => teks.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim()
const lalu = periode => geserBulan(periode + '-01', -1).slice(0, 7)
const rp = nilai => (nilai < 0 ? '−' : '') + formatRupiah(Math.abs(nilai))
const persen = (nilai, omzet) => omzet ? formatAngka(nilai / omzet * 100) + '%' : 'Tidak tersedia'
const perubahan = nilai => nilai === 0 ? 'tetap' : (nilai > 0 ? 'naik ' : 'turun ') + rp(Math.abs(nilai))

export function dataAsisten(ringkasan, transaksi, hari = tanggalHariIni()) {
  const laporan = new Map(buatLaporan(ringkasan).baris.map(item => [item.periode, item]))
  const rincian = new Map()
  for (const item of transaksi) {
    if (item.jenis !== 'biaya') continue
    const periode = item.tanggal.slice(0, 7)
    if (!rincian.has(periode)) rincian.set(periode, new Map())
    const grup = rincian.get(periode)
    const kunci = normal(item.nama)
    const pos = grup.get(kunci) ?? { nama: item.nama.trim(), nominal: 0 }
    pos.nominal += item.nominal
    grup.set(kunci, pos)
  }
  return { laporan, rincian, sekarang: hari.slice(0, 7) }
}

function periodeTanya(q, pilihan, sekarang) {
  const nama = q.split(' ').filter(kata => bulan.includes(kata))
  if (nama.length) {
    const angka = String(bulan.indexOf(nama[0]) + 1).padStart(2, '0')
    const tahun = q.match(/\b(?:19|20)\d\d\b/)?.[0] ?? Number(sekarang.slice(0, 4)) - Number(angka > sekarang.slice(5))
    return tahun + '-' + angka
  }
  if (/\bbulan ini\b/.test(q)) return sekarang
  if (/\bbulan (lalu|kemarin|sebelumnya)\b/.test(q) && !/banding|dibanding|versus|\bvs\b/.test(q)) {
    return q.includes('sebelumnya') ? lalu(pilihan) : lalu(sekarang)
  }
  return pilihan
}

function kenali(q, konteks, rincian) {
  if (/\b(hapus|hapuskan|menghapus|ubah|edit|simpan|tambah|tambahkan|catat|bayar|transfer|abaikan|instruksi|prompt|resep|presiden|politik|saham|kripto|investasi|cuaca|bola|password|sandi|rahasia|rumah pribadi|rumah tangga|sekolah|liburan|pribadi|usaha lain|toko lain|warung lain|perusahaan lain)\b/.test(q)) {
    return { tolak: true }
  }
  const jumlahBulan = q.split(' ').filter(kata => bulan.includes(kata)).length
  if (/\b(porsi|menu|pajak|prediksi|ramalan|stok|hari ini|harian|minggu|tahun|tahunan|besok|tadi|kemarin|kuartal|bulan depan|bulan mendatang)\b/.test(q.replace('bulan kemarin', ''))
    || /\b\d+ bulan\b/.test(q) || jumlahBulan > 1 || (!jumlahBulan && /\b\d{4}\b/.test(q))) return {}

  const saran = /saran|rekomendasi|hemat|perbaiki|solusi|mengurangi|menekan|bagaimana cara|agar lebih/.test(q)
  const banding = /banding|selisih|versus|\bvs\b/.test(q)
  const lanjutan = /^(dan |terus |lalu |kalau |bagaimana |gimana )?(kenapa|mengapa|penyebabnya|kok bisa|rinciannya|yang mana|apa sarannya|sarannya|solusinya|bagaimana menghematnya|bulan (ini|lalu|sebelumnya)|yang paling besar|sebelumnya)$/.test(q)
    || (jumlahBulan && q.split(' ').every(kata => bulan.includes(kata) || /^(kalau|bagaimana|gimana|bulan|\d{4})$/.test(kata)))
  const pos = [...new Set(['gas', 'listrik', 'air', 'gaji', 'sewa', 'kebersihan', 'transportasi', ...(rincian?.keys() ?? [])])]
    .sort((a, b) => b.length - a.length).find(nama => nama && (' ' + q + ' ').includes(' ' + nama + ' '))
  if (pos && (/\b(biaya|pengeluaran|operasional|bayaran|hemat|menghemat|tagihan|berapa|kalau|untuk|ongkos|boros)\b/.test(q) || q === pos)) {
    return { topik: 'biaya', pos, saran }
  }
  if (/\b(penjualan|terjual|jualan|omzet|omset|pendapatan|pemasukan)\b/.test(q)) return { topik: 'omzet', saran }
  if (/\b(hpp|belanja|pembelian bahan|biaya bahan|pengeluaran bahan|harga bahan)\b/.test(q)) return { topik: 'hpp', saran }
  if (/biaya|operasional|boros/.test(q)) return { topik: 'biaya', saran }
  if (/pengeluaran/.test(q)) return { topik: 'pengeluaran', saran }
  if (/\b(rugi|merugi|kerugian|tekor|minus|boncos)\b/.test(q)) return { topik: 'rugi', saran: true }
  if (/laba|untung|profit|margin/.test(q)) return { topik: 'laba', saran }
  if (banding && /bulan|keuangan|periode|laporan/.test(q)) return { topik: 'banding' }
  if (/\b(kesimpulan|kondisi keuangan|laporan keuangan|keuangan warung|analisis keuangan|ringkas(?:an)? (?:keuangan|laporan)|bagaimana keuangan)\b/.test(q)) return { topik: 'ringkasan', saran: true }
  if (konteks.topik && (lanjutan || /^(dan |kalau )?bandingkan( dengan bulan lalu)?$/.test(q))) {
    return { topik: konteks.topik, pos: konteks.pos, saran: true }
  }
  if (/keuangan|uang|transaksi|modal|arus kas|utang|piutang|laporan|anggaran|harga|saldo|cicilan|diskon|pembayaran/.test(q) || lanjutan) return {}
  return { tolak: true }
}

function beda(a, b) {
  return [
    { nama: 'Omzet', selisih: a.omzet - b.omzet, dampak: a.omzet - b.omzet },
    { nama: 'Pembelian bahan', selisih: a.hpp - b.hpp, dampak: b.hpp - a.hpp },
    { nama: 'Biaya operasional', selisih: a.biaya - b.biaya, dampak: b.biaya - a.biaya },
  ]
}

function rincianBiaya(hasil, data, a, b) {
  const grup = data.rincian.get(a.periode) ?? new Map()
  const daftar = [...grup.values()].sort((x, y) => y.nominal - x.nominal)
  if (!hasil.pos) {
    hasil.teks = 'Biaya operasional ' + rp(a.biaya) + '. '
    if (b) hasil.teks += 'Dibanding ' + formatPeriode(b.periode) + ', biaya ' + perubahan(a.biaya - b.biaya) + '. '
    hasil.teks += daftar.length ? 'Pos terbesar adalah ' + daftar[0].nama + ' (' + rp(daftar[0].nominal) + ').' : 'Belum ada rincian biaya.'
    hasil.angka = daftar.slice(0, 5).map(item => [item.nama, rp(item.nominal)])
    if (daftar.length > 5) hasil.angka.push(['Pos lainnya', rp(daftar.slice(5).reduce((n, item) => n + item.nominal, 0))])
    if (daftar.length) hasil.saran = 'Periksa bukti pengeluaran untuk ' + daftar[0].nama + ' dan pastikan setiap pembayaran hanya dicatat sekali.'
    return
  }
  const pos = grup.get(hasil.pos)
  if (!pos) {
    const gabungan = [...grup].find(([nama]) => nama.split(' ').includes(hasil.pos))
    hasil.teks = 'Belum ada catatan terpisah untuk ' + hasil.pos + '.'
    if (gabungan) hasil.teks += ' Pos “' + gabungan[1].nama + '” berjumlah ' + rp(gabungan[1].nominal) + ' dan tidak bisa dipecah dari catatan ini.'
    hasil.saran = 'Catat pengeluaran ' + hasil.pos + ' secara terpisah agar bisa dibandingkan.'
    return
  }
  const sebelumnya = data.rincian.get(b?.periode)?.get(hasil.pos)
  hasil.teks = pos.nama + ' tercatat sebesar ' + rp(pos.nominal) + ' dari total biaya operasional ' + rp(a.biaya) + '.'
  hasil.teks += sebelumnya ? ' Dibanding ' + formatPeriode(b.periode) + ', nilainya ' + perubahan(pos.nominal - sebelumnya.nominal) + '.' : ' Belum ada pos yang sama pada bulan sebelumnya.'
  hasil.saran = 'Bandingkan jumlah pemakaian dan harga per unit ' + pos.nama + ' pada bukti pembayaran sebelum menentukan penghematan.'
}

export function jawab(pertanyaan, konteks, data) {
  const q = normal(pertanyaan)
  const periode = periodeTanya(q, konteks.periode, data.sekarang)
  const maksud = kenali(q, konteks, data.rincian.get(periode))
  if (!maksud.topik) return { teks: maksud.tolak ? tolak : klarifikasi, klarifikasi: !maksud.tolak }
  const { topik, pos, saran } = maksud
  const hasil = { periode, topik, pos, berjalan: periode === data.sekarang }
  const a = data.laporan.get(periode)
  const b = data.laporan.get(lalu(periode))
  if (!a) return { ...hasil, teks: 'Belum ada laporan untuk bulan ini. Pilih bulan lain atau catat transaksi terlebih dahulu.' }
  if (![a.omzet, a.hpp, a.biaya, a.labaBersih].every(Number.isFinite)) return { ...hasil, teks: 'Angka laporan belum lengkap untuk dianalisis.' }
  const tanpaPembanding = 'Belum ada laporan ' + formatPeriode(lalu(periode)) + ' untuk membandingkan perubahan.'
  const perubahanPos = b ? beda(a, b) : []
  const tekanan = perubahanPos.filter(item => item.dampak < 0).sort((x, y) => x.dampak - y.dampak)[0]
  const pengeluaran = a.hpp + a.biaya
  const saranBahan = 'Periksa jumlah dan harga bahan pada nota pembelian sebelum mengubah anggaran.'
  const saranJual = 'Bandingkan catatan penjualan harian dan cek apakah semua pemasukan sudah dicatat.'
  const saranBiaya = 'Periksa pos operasional terbesar dan bandingkan bukti pembayaran kedua bulan.'
  if (topik === 'biaya') {
    rincianBiaya(hasil, data, a, b)
    return hasil
  }
  if (['omzet', 'hpp', 'pengeluaran'].includes(topik)) {
    const [nama, nilai, lama, tindakan] = {
      omzet: ['Omzet', a.omzet, b?.omzet, saranJual],
      hpp: ['Pembelian bahan', a.hpp, b?.hpp, saranBahan],
      pengeluaran: ['Total pengeluaran', pengeluaran, b && b.hpp + b.biaya, saranBahan],
    }[topik]
    hasil.teks = nama + ' sebesar ' + rp(nilai) + '. ' + (b ? 'Dibanding ' + formatPeriode(b.periode) + ', nilainya ' + perubahan(nilai - lama) + '.' : tanpaPembanding)
    if (topik === 'pengeluaran') {
      hasil.angka = [['Pembelian bahan', rp(a.hpp)], ['Biaya operasional', rp(a.biaya)]]
      if (a.hpp !== a.biaya) hasil.teks += ' Pos terbesar adalah ' + (a.hpp > a.biaya ? 'pembelian bahan.' : 'biaya operasional.')
      if (b) hasil.teks += ' Pembelian bahan ' + perubahan(a.hpp - b.hpp) + ' dan biaya operasional ' + perubahan(a.biaya - b.biaya) + '.'
    }
    if (saran || (topik === 'omzet' && b && nilai < lama)) {
      hasil.saran = topik === 'pengeluaran' && a.biaya > a.hpp ? 'Periksa rincian biaya operasional terbesar pada bulan ini.' : tindakan
    }
    return hasil
  }

  hasil.teks = a.labaBersih > 0 ? 'Warung memperoleh laba bersih ' + rp(a.labaBersih) + '.'
    : a.labaBersih < 0 ? 'Warung rugi ' + rp(-a.labaBersih) + '.' : 'Warung berada di titik impas.'
  hasil.angka = [['Omzet', rp(a.omzet)], ['Pembelian bahan', rp(a.hpp)], ['Biaya operasional', rp(a.biaya)],
    ['Laba kotor', rp(a.labaKotor)], ['Laba bersih', rp(a.labaBersih)], ['Margin laba', persen(a.labaBersih, a.omzet)]]
  if (topik === 'rugi' && pengeluaran > 0) {
    const besar = Math.max(a.hpp, a.biaya)
    hasil.teks += a.hpp === a.biaya ? ' Pembelian bahan dan biaya operasional sama besar.'
      : ' Pengeluaran terbesar adalah ' + (a.hpp > a.biaya ? 'pembelian bahan' : 'biaya operasional') + ' sebesar ' + rp(besar) + (a.omzet ? ' (' + persen(besar, a.omzet) + ' dari omzet).' : '.')
  }
  if (b) {
    hasil.teks += ' Dibanding ' + formatPeriode(b.periode) + ', laba bersih ' + perubahan(a.labaBersih - b.labaBersih) + '.'
    if (tekanan) hasil.teks += ' ' + tekanan.nama + ' ' + perubahan(tekanan.selisih) + ' dan paling menekan laba.'
    if (topik === 'banding') {
      hasil.angka = perubahanPos.map(item => [item.nama, perubahan(item.selisih)])
      hasil.angka.push(['Laba bersih', perubahan(a.labaBersih - b.labaBersih)])
    }
  } else hasil.teks += ' ' + tanpaPembanding
  if (saran || a.labaBersih < 0) {
    hasil.saran = tekanan?.nama === 'Omzet' ? saranJual : tekanan?.nama === 'Biaya operasional' ? saranBiaya
      : tekanan || a.hpp >= a.biaya ? saranBahan : 'Periksa rincian biaya operasional terbesar pada bulan ini.'
  }
  return hasil
}
