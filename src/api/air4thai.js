// ค่าฝุ่นวัดจริงจากสถานีของกรมควบคุมมลพิษ (Air4Thai) — อัปเดตทุกชั่วโมง ขอครั้งเดียวได้ครบทุกสถานี
// ใช้ลิงก์ /forweb/ เพราะอนุญาตให้เว็บอื่นดึงไปใช้ได้ (ลิงก์ของ air4thai.pcd.go.th ไม่อนุญาต)
// ค่า PM2.5/PM10 ที่ได้เป็นค่าเฉลี่ย 24 ชม. (เลข AQI ที่มาด้วยตรงกับสูตรดัชนีคุณภาพอากาศของไทยแบบเฉลี่ย 24 ชม.)
const AIR4THAI_URL = 'https://air4thai.com/forweb/getAQI_JSON.php'

/** ใช้สถานีที่ห่างไม่เกินนี้ ไกลกว่านี้ถือว่าไม่มีสถานีใกล้ */
export const MAX_STATION_KM = 50
/** สถานีที่ไม่ได้ส่งค่าใหม่นานกว่านี้ (เครื่องเสีย/ปิดซ่อม) ไม่นำมาใช้ — ไม่ใช้ 3 ชม. เพราะสถานีภาคใต้มักส่งช้ากว่าภาคอื่น ~3.5 ชม. */
const MAX_AGE_MS = 6 * 60 * 60 * 1000

/** ค่าที่วัดไม่ได้ Air4Thai ส่งมาเป็น "-1" หรือว่าง */
function measured(text) {
  const value = Number(text)
  return text !== '' && Number.isFinite(value) && value >= 0 ? value : null
}

/**
 * ข้อมูลดิบ → สถานีที่มีค่า PM2.5 และยังส่งค่าภายใน 6 ชม. ก่อน now
 * @returns {Array<{ id, name, lat, lon, pm25: number, pm10: number|null, time: string, measuredAt: number }>}
 */
export function parseStations(data, now) {
  return (data?.stations ?? []).flatMap((item) => {
    const last = item.AQILast
    const pm25 = measured(last?.PM25?.value)
    const lat = Number(item.lat)
    const lon = Number(item.long)
    // เวลาของ Air4Thai เป็นเวลาไทย
    const measuredAt = Date.parse(`${last?.date}T${last?.time}:00+07:00`)
    if (pm25 === null || !Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(measuredAt)) return []
    if (now - measuredAt > MAX_AGE_MS) return []
    return [
      {
        id: item.stationID,
        name: item.nameTH,
        lat,
        lon,
        pm25,
        pm10: measured(last.PM10?.value),
        time: last.time,
        measuredAt,
      },
    ]
  })
}

export async function fetchStations({ signal } = {}) {
  const response = await fetch(AIR4THAI_URL, { signal })
  if (!response.ok) throw new Error(`Air4Thai HTTP ${response.status}`)
  const stations = parseStations(await response.json(), Date.now())
  if (!stations.length) throw new Error('Air4Thai: ไม่มีสถานีที่ส่งค่าล่าสุด')
  return stations
}

/** ระยะทางบนผิวโลก (กม.) */
function distanceKm(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(a))
}

/** สถานีที่ใกล้จุดนี้ที่สุด ภายใน MAX_STATION_KM → { station, km } หรือ null ถ้าไม่มี */
export function nearestStation(stations, lat, lon) {
  let best = null
  for (const station of stations) {
    const km = distanceKm(lat, lon, station.lat, station.lon)
    if (km <= MAX_STATION_KM && (!best || km < best.km)) best = { station, km }
  }
  return best
}
