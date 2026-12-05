import { useCallback, useEffect, useState } from 'react'
import { fetchStations } from '../api/air4thai.js'

const REFRESH_MS = 10 * 60 * 1000
const REQUEST_TIMEOUT_MS = 12000

/**
 * ค่าฝุ่นวัดจริงของทุกสถานี — โหลดตอนเปิดแอป แล้วดึงใหม่ทุก 10 นาทีระหว่างที่เปิดค้างไว้
 * ดึงรอบใหม่ไม่ได้ → ใช้ชุดเดิมต่อ (หน้าจอบอกเวลาที่วัดไว้อยู่แล้ว)
 * @returns {{ status: 'loading'|'ready'|'error', stations: Array, retry: () => void }}
 */
export function useAirStations() {
  const [state, setState] = useState({ status: 'loading', stations: [] })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    let controller = null

    const load = () => {
      controller?.abort()
      const current = new AbortController()
      controller = current
      const timer = setTimeout(() => current.abort(), REQUEST_TIMEOUT_MS)
      fetchStations({ signal: current.signal })
        .then((stations) => {
          if (!cancelled) setState({ status: 'ready', stations })
        })
        .catch((error) => {
          if (cancelled) return
          console.warn('ดึงค่าฝุ่นจาก Air4Thai ไม่สำเร็จ', error)
          setState((previous) => (previous.stations.length ? previous : { status: 'error', stations: [] }))
        })
        .finally(() => clearTimeout(timer))
    }

    load()
    const interval = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(interval)
      controller?.abort()
    }
  }, [attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading', stations: [] })
    setAttempt((count) => count + 1)
  }, [])

  return { ...state, retry }
}
