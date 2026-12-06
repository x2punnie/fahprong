// เลือกค่าลมที่จะแสดงของพื้นที่ที่เลือก — แบบเดียวกับค่าฝุ่น: วัดจริงจากสถานีใกล้สุดก่อน ไม่มีค่อยใช้ค่าจากแบบจำลอง

const COMPASS = ['เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันออก', 'ตะวันออกเฉียงใต้', 'ใต้', 'ตะวันตกเฉียงใต้', 'ตะวันตก', 'ตะวันตกเฉียงเหนือ']

/** องศา (ทิศที่ลมพัดมา) → ชื่อทิศ 8 ทิศ */
export function compassName(degrees) {
  return COMPASS[Math.round(degrees / 45) % 8]
}

/**
 * @param live ผลของ nearestStation กับสถานีลมของกรมอุตุฯ (หรือ null)
 * @param current weather.current จาก Open-Meteo (ข้อมูลตัวอย่างไม่มีค่าลม → 'none')
 * @param stationsStatus สถานะการโหลดสถานีลม — บอกเหตุผลว่าทำไมต้องใช้ค่าจากแบบจำลอง
 */
export function pickWindReading({ live, current, stationsStatus }) {
  if (stationsStatus === 'loading') return { kind: 'loading' }
  if (live) {
    const { station, km } = live
    return { kind: 'station', speed: station.speed, direction: station.direction, time: station.time.slice(11, 16), station, km }
  }
  if (current.windSpeed == null) return { kind: 'none' }
  return {
    kind: 'estimate',
    speed: current.windSpeed,
    direction: current.windDirection,
    // "2026-12-06T10:45" → "10:45"
    time: current.time ? current.time.slice(11, 16) : null,
    reason: stationsStatus === 'error' ? 'offline' : 'far',
  }
}
