import { useCallback, useEffect, useState } from 'react'
import { fetchAirQuality } from '../api/airQuality.js'
import { fetchWeather } from '../api/weather.js'
import { createMockAir, createMockWeather } from '../data/mockData.js'

const REQUEST_TIMEOUT_MS = 12000
const EMPTY = { weather: null, air: null, usingMock: { weather: false, air: false } }

/**
 * ดึงพยากรณ์อากาศ + ค่าฝุ่นของพื้นที่ที่เลือก
 * ถ้า API ตัวไหนเชื่อมต่อไม่ได้ จะใช้ข้อมูลตัวอย่างแทนเฉพาะส่วนนั้น และบอกผ่าน usingMock
 * @returns {{ status: 'idle'|'loading'|'ready', weather, air, usingMock, reload: () => void }}
 */
export function useForecast(location) {
  const [reloadCount, setReloadCount] = useState(0)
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
      if (air.status === 'rejected') console.warn('ดึงค่าฝุ่นไม่สำเร็จ ใช้ข้อมูลตัวอย่างแทน', air.reason)
      setResult({
        location,
        reloadCount,
        weather: weather.status === 'fulfilled' ? weather.value : createMockWeather(),
        air: air.status === 'fulfilled' ? air.value : createMockAir(),
        usingMock: { weather: weather.status === 'rejected', air: air.status === 'rejected' },
      })
    })

    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [location, reloadCount])

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])

  if (!location) return { status: 'idle', ...EMPTY, reload }
  if (result && result.location === location && result.reloadCount === reloadCount) {
    return { status: 'ready', weather: result.weather, air: result.air, usingMock: result.usingMock, reload }
  }
  return { status: 'loading', ...EMPTY, reload }
}
