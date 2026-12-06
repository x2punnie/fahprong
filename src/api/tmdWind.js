// ลมวัดจริงจากสถานีกรมอุตุนิยมวิทยา ผ่าน API หลังบ้าน — ดู server/wind.js
import { fetchBackend } from './backend.js'

/** สถานีที่ไม่ได้ส่งค่าใหม่นานกว่านี้ไม่นำมาใช้ — กรมอุตุฯ วัดทุก 3 ชม. จึงยอมให้ขาดได้ 1 รอบ */
const MAX_AGE_MS = 6 * 60 * 60 * 1000

/** @returns {Promise<Array<{ id, name, province, lat, lon, time, speed, direction }>>} เฉพาะสถานีที่วัดภายใน 6 ชม. */
export async function fetchWindStations({ signal } = {}) {
  const data = await fetchBackend('/api/wind', { signal })
  const now = Date.now()
  const stations = (data?.stations ?? []).filter((station) => now - Date.parse(station.time) <= MAX_AGE_MS)
  if (!stations.length) throw new Error('wind: ไม่มีสถานีที่วัดล่าสุด')
  return stations
}
