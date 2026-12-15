// View Supabase memakai total_pemasukan dan total_pembelian_bahan untuk omzet dan HPP.
const alias = {
  periode: ['periode', 'bulan', 'month', 'periode_bulan'],
  tahun: ['tahun', 'year'],
  omzet: ['total_pemasukan', 'omzet', 'total_pendapatan', 'total_penjualan', 'pendapatan', 'penjualan'],
  hpp: ['total_pembelian_bahan', 'hpp', 'total_hpp', 'total_bahan_baku', 'harga_pokok_penjualan'],
  labaKotor: ['laba_kotor', 'total_laba_kotor', 'gross_profit'],
  biaya: ['biaya', 'total_biaya', 'total_operasional', 'biaya_operasional', 'total_biaya_operasional'],
  labaBersih: ['laba_bersih', 'laba', 'total_laba', 'total_laba_bersih', 'net_profit'],
}

const kolomDikenal = new Set(Object.values(alias).flat())
const polaBulan = /^\d{4}-(0[1-9]|1[0-2])$/

function angkanya(baris, grup) {
  for (const kolom of alias[grup]) {
    const nilai = baris[kolom]
    if (typeof nilai !== 'number' && (typeof nilai !== 'string' || !nilai.trim())) continue
    const angka = Number(nilai)
    if (Number.isFinite(angka)) return angka
  }
  return null
}

function periodeBaris(baris) {
  const nilai = alias.periode.map((kolom) => baris[kolom])
    .find((item) => (typeof item === 'string' && item.trim()) || typeof item === 'number')
  if (nilai === undefined) return null

  const teks = String(nilai).trim()
  const iso = teks.match(/^(\d{4})-(\d{1,2})(?:$|[-T ])/)
  if (iso) {
    const hasil = `${iso[1]}-${iso[2].padStart(2, '0')}`
    if (polaBulan.test(hasil)) return hasil
  }
  const tahun = angkanya(baris, 'tahun')
  if (/^\d{1,2}$/.test(teks) && Number.isInteger(tahun)) {
    const hasil = `${tahun}-${teks.padStart(2, '0')}`
    if (polaBulan.test(hasil)) return hasil
  }
  return teks
}

function selisih(a, b) {
  return a === null || b === null ? null : a - b
}

export function petakanRingkasan(baris) {
  const omzet = angkanya(baris, 'omzet')
  const hpp = angkanya(baris, 'hpp')
  const biaya = angkanya(baris, 'biaya')
  const labaKotor = angkanya(baris, 'labaKotor') ?? selisih(omzet, hpp)
  return {
    periode: periodeBaris(baris), omzet, hpp, labaKotor, biaya,
    labaBersih: angkanya(baris, 'labaBersih') ?? selisih(labaKotor, biaya),
  }
}

export function buatLaporan(data) {
  const sumber = data.filter((baris) => baris && typeof baris === 'object' && !Array.isArray(baris))
    .map((mentah) => ({ mentah, nilai: petakanRingkasan(mentah) }))
    .sort((a, b) => {
      const pertama = a.nilai.periode
      const kedua = b.nilai.periode
      return polaBulan.test(pertama) && polaBulan.test(kedua) ? pertama.localeCompare(kedua)
        : Number(polaBulan.test(pertama)) - Number(polaBulan.test(kedua))
    })

  const mentah = sumber.map((baris) => baris.mentah)
  const semuaKolom = [...new Set(mentah.flatMap(Object.keys))]
  return {
    baris: sumber.map(({ nilai }) => nilai),
    mentah,
    semuaKolom,
    kolomTambahan: semuaKolom.filter((kolom) => !kolomDikenal.has(kolom)),
  }
}
