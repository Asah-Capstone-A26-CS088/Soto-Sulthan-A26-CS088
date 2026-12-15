import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, CircleAlert, CircleCheck, Clock3, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { aturUlangSandi, pakaiMock } from '../api/services'
import { Merek } from '../components/Layout'
import { ErrorState, TombolSibuk } from '../components/States'
import { useSubmit } from '../hooks/useSubmit'
import { cocokkanSandi, tokenPemulihan } from '../utils/login'
import { FormField } from '../components/FormField'
import './Login.css'

function KolomSandi({ label, placeholder, registrasi, error, autoComplete = 'new-password' }) {
  const [terlihat, setTerlihat] = useState(false)
  const IkonSandi = terlihat ? EyeOff : Eye
  return (
    <FormField label={label} error={error}>
      {(atribut) => (
        <div className="login-input">
          <LockKeyhole aria-hidden="true" />
          <input {...atribut} type={terlihat ? 'text' : 'password'} autoComplete={autoComplete}
            placeholder={placeholder} required {...registrasi} />
          <button type="button" aria-label={(terlihat ? 'Sembunyikan ' : 'Tampilkan ') + label.toLowerCase()}
            onClick={() => setTerlihat(!terlihat)}>
            <IkonSandi aria-hidden="true" size={21} />
          </button>
        </div>
      )}
    </FormField>
  )
}

function FormSandi({ token, selesai }) {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const { kirim, loading, error } = useSubmit(
    ({ sandi }) => aturUlangSandi(token, sandi),
    { toastHasil: false, sukses: selesai },
  )
  return (
    <form noValidate onSubmit={handleSubmit(kirim)}>
      <p className="login-pengantar">Gunakan kata sandi yang sulit ditebak.</p>
      {pakaiMock && <p className="demo-sandi">Simulasi saja. Gunakan kata sandi contoh.</p>}
      <fieldset disabled={loading}>
        <KolomSandi label="Kata sandi baru" placeholder="Masukkan kata sandi baru"
          registrasi={register('sandi', {
            validate: nilai => Boolean(nilai.trim()) || 'Masukkan kata sandi baru.',
            deps: 'konfirmasi',
          })}
          error={errors.sandi?.message} />
        <KolomSandi label="Konfirmasi kata sandi baru" placeholder="Ulangi kata sandi baru"
          registrasi={register('konfirmasi', {
            required: 'Ulangi kata sandi baru.',
            validate: (nilai, data) => cocokkanSandi(data.sandi, nilai),
          })}
          error={errors.konfirmasi && <><CircleAlert size={16} aria-hidden="true" />{errors.konfirmasi.message}</>} />
      </fieldset>
      {error && <ErrorState pesan={error} />}
      <TombolSibuk type="submit" loading={loading} teks="Simpan kata sandi baru" />
    </form>
  )
}

export function ResetPassword() {
  const { search, hash } = useLocation()
  const navigasi = useNavigate()
  const judulRef = useRef(null)
  const [token, setToken] = useState(() => tokenPemulihan(search, hash))
  const [berhasil, setBerhasil] = useState(false)
  const aktif = token && (!pakaiMock || token === 'demo')
  const judul = aktif ? 'Atur ulang kata sandi'
    : berhasil ? (pakaiMock ? 'Simulasi berhasil' : 'Kata sandi berhasil diubah')
      : 'Tautan kedaluwarsa'

  useEffect(() => {
    // Simpan token hanya selama form terbuka, jangan teruskan ke riwayat atau halaman login.
    if (search || hash) navigasi('/reset-password', { replace: true })
  }, [search, hash, navigasi])

  useEffect(() => {
    document.title = judul + ' | Soto Ayam Sulthan'
    if (!aktif) judulRef.current.focus()
    return () => { document.title = 'Soto Ayam Sulthan' }
  }, [judul, aktif])

  function selesai(sukses) {
    setToken(null)
    setBerhasil(sukses)
  }

  return (
    <main className="login">
      <header className="login-merek"><Merek login /></header>
      <section className="login-panel" aria-labelledby="judul-reset">
        <div className="login-isi atur-sandi">
          {!aktif && (
            <span className={berhasil ? 'status-sandi' : 'status-sandi lama'} aria-hidden="true">
              {berhasil ? <CircleCheck size={29} /> : <Clock3 size={28} />}
            </span>
          )}
          <h1 id="judul-reset" ref={judulRef} tabIndex={-1}>{judul}</h1>
          {aktif ? <FormSandi token={token} selesai={selesai} /> : berhasil ? (
            <>
              <p className="login-pengantar">
                {pakaiMock ? 'Kata sandi akun contoh tetap sama.' : 'Silakan masuk dengan kata sandi baru Anda.'}
              </p>
              <Link to="/login" replace className="tombol tombol-utama">Masuk</Link>
            </>
          ) : (
            <>
              <p className="login-pengantar">Minta tautan pemulihan baru untuk mengatur ulang kata sandi Anda.</p>
              <Link to="/lupa-kata-sandi" replace className="tombol tombol-utama">Minta tautan baru</Link>
            </>
          )}
          {!berhasil && (
            <Link to="/login" replace className="login-kembali">
              <ArrowLeft size={17} aria-hidden="true" /> Kembali ke halaman masuk
            </Link>
          )}
        </div>
      </section>
    </main>
  )
}
