// เลือกค่าฝุ่นที่จะแสดงของพื้นที่ที่เลือก — ใช้ร่วมกันทั้งหน้าหลัก หน้าค่าฝุ่น และแผนที่

/** ค่าจากสถานีวัด (ผลของ nearestStation) */
export function stationReading({ station, km }) {
  return { kind: 'station', pm25: station.pm25, pm10: station.pm10, time: station.time, station, km }
}

/**
 * วัดจริงจากสถานีใกล้ที่สุดก่อน → ไม่มีสถานีในระยะ ค่อยใช้ค่าประมาณจากแบบจำลอง → ไม่มีทั้งคู่ = 'none'
 * @param live ผลของ nearestStation (หรือ null)
 * @param air ผลของ fetchAirQuality (ค่าว่างถ้าโหลดไม่ได้)
 * @param stationsStatus สถานะการโหลดสถานี — บอกเหตุผลว่าทำไมต้องใช้ค่าประมาณ
 */
export function pickPmReading({ live, air, stationsStatus }) {
  if (live) return stationReading(live)
  const pm25 = air.avg24h.pm25
  if (pm25 === null) return { kind: 'none', pm25: null, pm10: null, time: null }
  return {
    kind: 'estimate',
    pm25,
    pm10: air.avg24h.pm10,
    // "2026-12-05T21:00" → "21:00"
    time: air.current.time ? air.current.time.slice(11, 16) : null,
    reason: stationsStatus === 'error' ? 'offline' : 'far',
  }
}
