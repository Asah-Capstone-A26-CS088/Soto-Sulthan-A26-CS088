import { useCallback, useEffect, useState } from 'react'

export function useFetch(muat) {
  const [versi, setVersi] = useState(0)
  const [status, setStatus] = useState({ data: null, error: null, loading: true })
  const cobaLagi = useCallback(() => setVersi((nilai) => nilai + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    setStatus((lama) => ({ ...lama, loading: true, error: null }))
    muat({ signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setStatus({ data, error: null, loading: false })
      },
      (error) => {
        if (!controller.signal.aborted) {
          setStatus((lama) => ({ ...lama, error: error.message, loading: false }))
        }
      },
    )
    return () => controller.abort()
  }, [muat, versi])

  return { ...status, cobaLagi }
}
