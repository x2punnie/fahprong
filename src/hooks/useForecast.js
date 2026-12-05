import { useCallback, useEffect, useState } from 'react'
import { fetchAirQuality } from '../api/airQuality.js'
import { fetchWeather } from '../api/weather.js'
import { createMockWeather } from '../data/mockData.js'

const REQUEST_TIMEOUT_MS = 12000
const AIR_REFRESH_MS = 15 * 60 * 1000
// โหลดค่าฝุ่นไม่ได้ → ไม่มีค่า (หน้าจอบอก "ยังไม่มีข้อมูลค่าฝุ่น") ไม่ใช้ตัวเลขตัวอย่าง เพราะคนอาจเข้าใจว่าเป็นค่าจริง
const EMPTY_AIR = { current: { time: null, pm25: null, pm10: null }, avg24h: { pm25: null, pm10: null }, daily: [] }
const EMPTY = { weather: null, air: null, usingMock: { weather: false }, airFailed: false, airRefreshFailed: false }

/**
 * ดึงพยากรณ์อากาศ + ค่าฝุ่น (ค่าประมาณจากแบบจำลอง) ของพื้นที่ที่เลือก แล้วดึงค่าฝุ่นใหม่ทุก 15 นาที
 * - สภาพอากาศเชื่อมต่อไม่ได้ → ใช้ข้อมูลตัวอย่างแทน และบอกผ่าน usingMock.weather
 * - ค่าฝุ่นเชื่อมต่อไม่ได้ตอนแรก → airFailed / ดึงรอบใหม่ไม่ได้ → ใช้ค่าเดิมต่อ และบอกผ่าน airRefreshFailed
 * @returns {{ status: 'idle'|'loading'|'ready', weather, air, usingMock, airFailed, airRefreshFailed,
 *   reload: () => void, retryAir: () => void }}
 */
export function useForecast(location) {
  const [reloadCount, setReloadCount] = useState(0)
  const [airAttempt, setAirAttempt] = useState(0)
  // ผลลัพธ์ล่าสุด พร้อมบอกว่าเป็นของพื้นที่ไหน / ลองใหม่ครั้งที่เท่าไร
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!location) return undefined

    let cancelled = false
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    Promise.allSettled([
      fetchWeather(location.latitude, location.longitude, { signal: controller.signal }),
      fetchAirQuality(location.latitude, location.longitude, { signal: controller.signal }),
    ]).then(([weather, air]) => {
      clearTimeout(timer)
      if (cancelled) return
      if (weather.status === 'rejected') console.warn('ดึงพยากรณ์อากาศไม่สำเร็จ ใช้ข้อมูลตัวอย่างแทน', weather.reason)
      if (air.status === 'rejected') console.warn('ดึงค่าฝุ่นไม่สำเร็จ', air.reason)
      setResult({
        location,
        reloadCount,
        weather: weather.status === 'fulfilled' ? weather.value : createMockWeather(),
        air: air.status === 'fulfilled' ? air.value : EMPTY_AIR,
        usingMock: { weather: weather.status === 'rejected' },
        airFailed: air.status === 'rejected',
        airRefreshFailed: false,
      })
    })

    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [location, reloadCount])

  // ดึงค่าฝุ่นใหม่ทุก 15 นาที (หรือทันทีเมื่อกด "ลองใหม่") โดยไม่ขึ้นหน้าโหลด — ตัวเลขเปลี่ยนเงียบๆ
  useEffect(() => {
    if (!location) return undefined

    let cancelled = false
    let controller = null
    // อัปเดตเฉพาะผลของพื้นที่นี้ (ถ้าผู้ใช้เปลี่ยนพื้นที่ไปแล้ว ไม่ต้องทำอะไร)
    const update = (change) => setResult((current) => (current?.location === location ? change(current) : current))

    const load = () => {
      controller?.abort()
      const request = new AbortController()
      controller = request
      const timer = setTimeout(() => request.abort(), REQUEST_TIMEOUT_MS)
      fetchAirQuality(location.latitude, location.longitude, { signal: request.signal })
        .then((air) => {
          if (!cancelled) update((current) => ({ ...current, air, airFailed: false, airRefreshFailed: false }))
        })
        .catch((error) => {
          if (cancelled) return
          console.warn('ดึงค่าฝุ่นรอบใหม่ไม่สำเร็จ', error)
          // ยังไม่เคยได้ค่าเลย (airFailed) → แถบแจ้งเตือนด้านบนบอกอยู่แล้ว ไม่ต้องแจ้งซ้ำ
          update((current) => ({ ...current, airRefreshFailed: !current.airFailed }))
        })
        .finally(() => clearTimeout(timer))
    }

    if (airAttempt > 0) load()
    const interval = setInterval(load, AIR_REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(interval)
      controller?.abort()
    }
  }, [location, reloadCount, airAttempt])

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])
  const retryAir = useCallback(() => setAirAttempt((count) => count + 1), [])

  if (!location) return { status: 'idle', ...EMPTY, reload, retryAir }
  if (result && result.location === location && result.reloadCount === reloadCount) {
    const { weather, air, usingMock, airFailed, airRefreshFailed } = result
    return { status: 'ready', weather, air, usingMock, airFailed, airRefreshFailed, reload, retryAir }
  }
  return { status: 'loading', ...EMPTY, reload, retryAir }
}
