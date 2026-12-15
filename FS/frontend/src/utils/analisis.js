import { formatAngka, formatRupiah, tanggalHariIni } from './format.js'
import { geserBulan, geserHari } from './kalender.js'
import { petakanRingkasan } from './ringkasanMapper.js'
import { validasiTanggal } from './validasi.js'

export function periodeCepat(hari = tanggalHariIni()) {
  const awal = hari.slice(0, 7) + '-01'
  return [
    { label: '7 hari terakhir', dari: geserHari(hari, -6), sampai: hari },
    { label: 'Bulan ini', dari: awal, sampai: hari },
    { label: 'Bulan lalu', dari: geserBulan(awal, -1), sampai: geserHari(awal, -1) },
  ]
}

export function cekRentang({ dari, sampai }, hari = tanggalHariIni()) {
  if (!dari || !sampai) return 'Pilih tanggal mulai dan tanggal akhir.'
  for (const nilai of [dari, sampai]) {
    const valid = validasiTanggal(nilai, hari)
    if (valid !== true) return valid
  }
  return dari > sampai ? 'Tanggal akhir harus sama atau setelah tanggal mulai.' : ''
}

export function periodeSesuai(respons, { dari, sampai }) {
  return respons?.from === dari && respons?.to === sampai
}

// Express lama mengabaikan parameter tanggal dan mengembalikan semua bulan.
// Hanya bulan utuh (termasuk bulan berjalan sampai hari ini) yang bisa dipakai.
export function pilihRingkasan(respons, rentang, hari = tanggalHariIni()) {
  if (!Array.isArray(respons?.data)) throw new Error('Data laporan tidak dapat dibaca.')
  const { dari, sampai } = rentang
  const sesuai = periodeSesuai(respons, rentang)
  if (!sesuai && (respons.from || respons.to)) throw new Error('Periode laporan tidak sesuai.')
  const awal = dari.slice(0, 7)
  const akhir = sampai.slice(0, 7)
  return respons.data.filter(item => {
    const bulan = petakanRingkasan(item).periode
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan)) throw new Error('Bulan laporan tidak terbaca.')
    if (bulan < awal || bulan > akhir) return false
    if (sesuai) return true
    const sebagianAwal = bulan === awal && !dari.endsWith('-01')
    const sebagianAkhir = bulan === akhir && sampai !== hari && geserHari(sampai, 1).slice(0, 7) === akhir
    if (sebagianAwal || sebagianAkhir) {
      throw new Error('Server baru menyediakan laporan bulanan. Pilih Bulan ini atau Bulan lalu untuk melihat angka yang sesuai.')
    }
    return true
  })
}

export function hitungAnalisis(baris) {
  if (!baris.length) return null
  const total = { omzet: 0, hpp: 0, biaya: 0 }
  for (const item of baris) {
    const nilai = petakanRingkasan(item)
    for (const kunci of Object.keys(total)) {
      if (!Number.isFinite(nilai[kunci])) throw new Error('Data penjualan atau pengeluaran belum lengkap.')
      total[kunci] += Math.round(nilai[kunci] * 100)
    }
  }
  const { omzet, hpp, biaya } = total
  const keluar = hpp + biaya
  const laba = omzet - keluar
  return {
    omzet: omzet / 100, hpp: hpp / 100, biaya: biaya / 100,
    kotor: (omzet - hpp) / 100, keluar: keluar / 100, laba: laba / 100,
    margin: omzet ? laba / omzet * 100 : null,
    porsiBahan: keluar ? hpp / keluar * 100 : null,
    status: laba > 0 ? 'Laba bersih' : laba < 0 ? 'Rugi bersih' : 'Impas',
  }
}

export function narasiLokal({ omzet, hpp, biaya, keluar, laba }) {
  let teks = 'Warung impas. Total penjualan sama dengan pengeluaran.'
  if (laba > 0) teks = `Dari omzet ${formatRupiah(omzet)}, warung memperoleh laba bersih ${formatRupiah(laba)} setelah dikurangi seluruh pengeluaran.`
  if (laba < 0) teks = `Pengeluaran sebesar ${formatRupiah(keluar)} melebihi omzet ${formatRupiah(omzet)}. Warung rugi ${formatRupiah(-laba)}.`

  if (!omzet || !keluar) {
    const saran = !omzet ? 'Periksa apakah semua penjualan selama periode ini sudah dicatat.' : 'Periksa apakah semua pembelian bahan dan biaya operasional sudah dicatat.'
    return { teks, saran }
  }
  if (hpp === biaya) return { teks, saran: 'Tinjau kedua kelompok biaya karena jumlahnya sama besar.' }
  const bahan = hpp > biaya
  const terbesar = bahan ? 'Pembelian bahan baku' : 'Biaya operasional'
  teks += ` ${terbesar} menjadi pengeluaran terbesar, sebesar ${formatAngka(Math.max(hpp, biaya) / omzet * 100)}% dari omzet.`
  const saran = bahan
    ? 'Cocokkan pembelian bahan baku dengan jumlah yang terpakai agar sisa bahan tidak terbuang.'
    : 'Periksa rincian biaya operasional dan tinjau pengeluaran terbesar yang masih bisa dihemat.'
  return { teks, saran }
}
