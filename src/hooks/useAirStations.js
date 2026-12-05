import { useCallback, useEffect, useState } from 'react'
import { fetchStations } from '../api/air4thai.js'

const REFRESH_MS = 15 * 60 * 1000
const REQUEST_TIMEOUT_MS = 12000

/**
 * ค่าฝุ่นวัดจริงของทุกสถานี — โหลดตอนเปิดแอป แล้วดึงใหม่ทุก 15 นาทีระหว่างที่เปิดค้างไว้
 * ดึงรอบใหม่ไม่ได้ → ใช้ชุดเดิมต่อ และบอกผ่าน refreshFailed (หน้าจอแจ้งผู้ใช้ว่ากำลังเห็นค่าเมื่อไร)
 * @returns {{ status: 'loading'|'ready'|'error', stations: Array, refreshFailed: boolean, retry: () => void }}
 */
export function useAirStations() {
  const [state, setState] = useState({ status: 'loading', stations: [], refreshFailed: false })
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
          if (!cancelled) setState({ status: 'ready', stations, refreshFailed: false })
        })
        .catch((error) => {
          if (cancelled) return
          console.warn('ดึงค่าฝุ่นจาก Air4Thai ไม่สำเร็จ', error)
          setState((previous) =>
            previous.stations.length
              ? { ...previous, refreshFailed: true }
              : { status: 'error', stations: [], refreshFailed: false },
          )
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

  // ลองใหม่ทันที — ถ้ายังมีข้อมูลชุดเดิม ให้แสดงต่อระหว่างรอ (ไม่ขึ้นหน้าโหลดทั้งหน้า)
  const retry = useCallback(() => {
    setState((previous) =>
      previous.stations.length ? previous : { status: 'loading', stations: [], refreshFailed: false },
    )
    setAttempt((count) => count + 1)
  }, [])

  return { ...state, retry }
}
