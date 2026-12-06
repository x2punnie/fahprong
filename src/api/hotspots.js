// จุดความร้อนจากดาวเทียม (NASA FIRMS) ผ่าน API หลังบ้าน — ดู server/hotspots.js
import { fetchBackend } from './backend.js'

/** @returns {Promise<{ satellites: string[], updatedAt: string, hotspots: Array<{ lat, lon, time }> }>} */
export async function fetchHotspots({ signal } = {}) {
  const data = await fetchBackend('/api/hotspots', { signal })
  if (!Array.isArray(data?.hotspots) || !data.satellites?.length) throw new Error('hotspots: รูปแบบข้อมูลไม่ถูกต้อง')
  return data
}
