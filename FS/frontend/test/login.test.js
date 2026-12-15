import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pesanGoogle, tujuanLogin, sesiPemilik, tokenPemulihan, cocokkanSandi } from '../src/utils/login.js'

test('membaca satu token pemulihan dari query atau fragmen tautan email', () => {
  assert.equal(tokenPemulihan('?token_hash=contoh&type=recovery', ''), 'contoh')
  assert.equal(tokenPemulihan('', '#type=recovery&token_hash=contoh'), 'contoh')
  assert.equal(tokenPemulihan('?token_hash=contoh', ''), 'contoh')
})

test('tautan kosong, ganda, gagal atau untuk tujuan lain tidak membuka form', () => {
  for (const url of ['', '?token_hash=', '?token_hash=%20', '?code=abc', '?token_hash=a&token_hash=b',
    '?type=signup&token_hash=a', '?token_hash=a&error=access_denied', '?token_hash=a&error_code=otp_expired']) {
    assert.equal(tokenPemulihan(url, ''), null)
  }
  assert.equal(tokenPemulihan('?token_hash=a', '#token_hash=b'), null)
})

test('konfirmasi mencocokkan kata sandi persis, termasuk huruf besar dan spasi', () => {
  assert.equal(cocokkanSandi('Contoh 123', 'Contoh 123'), true)
  assert.notEqual(cocokkanSandi('Contoh 123', 'contoh 123'), true)
  assert.notEqual(cocokkanSandi('Contoh 123', 'Contoh 123 '), true)
})

test('sesi hanya menerima akun pemilik yang masuk melalui Google', () => {
  const pemilik = { email: 'pemilik@example.com', role: 'owner', provider: 'google' }
  assert.deepEqual(sesiPemilik({ user: pemilik }), { email: pemilik.email })
  for (const atribut of [{ role: 'staff' }, { email: ' ' }, { provider: 'email' }, { provider: undefined }]) {
    assert.equal(sesiPemilik({ user: { ...pemilik, ...atribut } }), null)
  }
  assert.equal(sesiPemilik(null), null)
})

test('kesalahan Google menggunakan pesan lokal tanpa mencetak parameter bebas', () => {
  assert.equal(pesanGoogle(null), '')
  assert.match(pesanGoogle('not_owner'), /tidak memiliki akses/)
  assert.match(pesanGoogle('access_denied'), /dibatalkan/)
  assert.doesNotMatch(pesanGoogle('kode-rahasia'), /kode-rahasia/)
})

test('tujuan sesudah login hanya boleh menuju halaman lokal', () => {
  assert.equal(tujuanLogin('/riwayat?jenis=biaya'), '/riwayat?jenis=biaya')
  for (const url of [null, '//luar.test', 'https://luar.test', '/login', '/reset-password?token_hash=a', '/\\luar.test']) {
    assert.equal(tujuanLogin(url), '/')
  }
})
