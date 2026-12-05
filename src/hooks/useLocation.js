import { useCallback, useEffect, useRef, useState } from 'react'
import { provinceCodeNear } from '../data/thaiAreas.js'

const GPS_OPTIONS = { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 }
const supportsGps = typeof navigator !== 'undefined' && 'geolocation' in navigator

/**
 * ตำแหน่งของผู้ใช้: ขอ GPS อัตโนมัติตอนเปิดแอป ถ้าไม่ได้ ให้ผู้ใช้เลือกจังหวัด/อำเภอเอง
 * gpsStatus: 'idle' | 'locating' | 'ok' | 'denied' | 'unavailable' | 'unsupported'
 */
export function useLocation() {
  const [location, setLocation] = useState(null)
  const [gpsStatus, setGpsStatus] = useState(supportsGps ? 'locating' : 'unsupported')
  // ใช้ป้องกันผล GPS ที่มาช้า ทับพื้นที่ที่ผู้ใช้เพิ่งเลือกเอง
  const requestIdRef = useRef(0)

  const startGpsLookup = useCallback(() => {
    const requestId = ++requestIdRef.current
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (requestId !== requestIdRef.current) return
        setGpsStatus('ok')
        setLocation({
          name: 'ตำแหน่งปัจจุบันของคุณ',
          detail: '',
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          // ใช้เน้นจังหวัดของผู้ใช้บนแผนที่ฝุ่น
          provinceCode: provinceCodeNear(position.coords.latitude, position.coords.longitude),
          source: 'gps',
        })
      },
      (error) => {
        if (requestId !== requestIdRef.current) return
        setGpsStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable')
      },
      GPS_OPTIONS,
    )
  }, [])

  /** ผู้ใช้กดปุ่ม "ใช้ตำแหน่งปัจจุบันของฉัน" */
  const requestGps = useCallback(() => {
    if (!supportsGps) {
      setGpsStatus('unsupported')
      return
    }
    setGpsStatus('locating')
    startGpsLookup()
  }, [startGpsLookup])

  const chooseLocation = useCallback((place) => {
    requestIdRef.current++
    setGpsStatus('idle')
    setLocation({ ...place, source: 'picker' })
  }, [])

  // เปิดแอปครั้งแรก → ขอตำแหน่งอัตโนมัติ
  useEffect(() => {
    if (supportsGps) startGpsLookup()
  }, [startGpsLookup])

  return { location, gpsStatus, requestGps, chooseLocation }
}
