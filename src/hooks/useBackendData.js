import { useCallback, useEffect, useState } from 'react'

const REQUEST_TIMEOUT_MS = 20000

/**
 * โหลดข้อมูลครั้งเดียวตอนเปิดส่วนนั้น + ปุ่มลองใหม่
 * @param fetcher ฟังก์ชันระดับโมดูล ({ signal }) => Promise (ต้องเป็นตัวเดิมทุกครั้ง)
 * @returns {{ status: 'loading'|'ready'|'error', data: any, retry: () => void }}
 */
export function useBackendData(fetcher) {
  const [state, setState] = useState({ status: 'loading', data: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    fetcher({ signal: controller.signal })
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', data })
      })
      .catch((error) => {
        if (cancelled) return
        console.warn('โหลดข้อมูลไม่สำเร็จ', error)
        setState({ status: 'error', data: null })
      })
      .finally(() => clearTimeout(timer))
    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [fetcher, attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading', data: null })
    setAttempt((count) => count + 1)
  }, [])

  return { ...state, retry }
}
