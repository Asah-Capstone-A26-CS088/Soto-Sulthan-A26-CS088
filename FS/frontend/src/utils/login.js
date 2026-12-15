export function tokenPemulihan(search, hash) {
  const params = new URLSearchParams(search)
  for (const [nama, nilai] of new URLSearchParams(hash.replace(/^#/, ''))) {
    params.append(nama, nilai)
  }
  const tokens = params.getAll('token_hash')
  if (params.has('error') || params.has('error_code') || params.getAll('type').some(type => type !== 'recovery')) return null
  return tokens.length === 1 && tokens[0].trim() ? tokens[0] : null
}

export function cocokkanSandi(sandi, konfirmasi) {
  return sandi === konfirmasi || 'Kata sandi belum sama. Coba lagi.'
}

export function sesiPemilik(data) {
  const akun = data?.user
  if (akun?.role !== 'owner' || akun.provider !== 'google') return null
  if (typeof akun.email !== 'string' || !akun.email.trim()) return null
  return { email: akun.email }
}

export function pesanGoogle(kode) {
  if (!kode) return ''
  if (['not_owner', 'forbidden', 'unauthorized'].includes(kode)) {
    return 'Akun ini tidak memiliki akses. Pilih akun Google yang terdaftar sebagai pemilik warung.'
  }
  if (kode === 'access_denied') return 'Proses masuk dibatalkan. Silakan coba lagi.'
  return 'Belum bisa masuk dengan Google. Silakan coba lagi.'
}

export function tujuanLogin(tujuan) {
  if (typeof tujuan !== 'string' || !/^\/(?![\\/])/.test(tujuan)) return '/'
  const url = new URL(tujuan, 'https://lokal.invalid')
  if (url.origin !== 'https://lokal.invalid' || url.pathname.startsWith('//')) return '/'
  if (['/login', '/reset-password', '/lupa-kata-sandi'].includes(url.pathname)) return '/'
  return url.pathname + url.search
}
