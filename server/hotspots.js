// จุดความร้อนจากดาวเทียม VIIRS ของ NASA FIRMS — ไฟล์ 24 ชม. ของเอเชียตะวันออกเฉียงใต้
// ลิงก์ไฟล์มาจากหน้าทางการ https://firms.modaps.eosdis.nasa.gov/active_fire/ (โหลดได้โดยไม่ต้องใช้ key)
// ไฟล์ไม่มี CORS เบราว์เซอร์ดึงตรงไม่ได้ จึงดึงผ่านเซิร์ฟเวอร์ แล้วส่งเฉพาะจุดในกรอบประเทศไทย
// ความหมายของแต่ละคอลัมน์: https://www.earthdata.nasa.gov/data/tools/firms/active-fire-data-attributes-modis-viirs
import { dataResponse, errorResponse } from './publicData.js'

const SOURCES = [
  {
    satellite: 'NOAA-20',
    url: 'https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-20-viirs-c2/csv/J1_VIIRS_C2_SouthEast_Asia_24h.csv',
  },
  {
    satellite: 'NOAA-21',
    url: 'https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-21-viirs-c2/csv/J2_VIIRS_C2_SouthEast_Asia_24h.csv',
  },
]
// กรอบสี่เหลี่ยมรอบประเทศไทย — ฝั่งเว็บแยกเข้าจังหวัดด้วยขอบเขตจริงอีกที (จุดนอกประเทศถูกตัดทิ้งตอนนั้น)
const BOUNDS = { south: 5.5, north: 20.6, west: 97.3, east: 105.7 }
const WINDOW_MS = 24 * 60 * 60 * 1000
const TIMEOUT_MS = 15000
const CACHE_SECONDS = 30 * 60

/**
 * CSV ของ FIRMS → จุดในกรอบประเทศไทยที่ตรวจพบภายใน 24 ชม. ก่อน now
 * ไม่เอาจุดความเชื่อมั่น "low" (NASA ระบุว่ากลางวันมักเป็นแสงแดดสะท้อน)
 * @returns {Array<{ lat: number, lon: number, time: string }>} time = เวลาที่ดาวเทียมผ่าน (UTC, ISO)
 */
export function parseHotspots(csv, now) {
  const [header, ...rows] = csv.trim().split(/\r?\n/)
  const columns = header.split(',')
  const at = (name) => {
    const index = columns.indexOf(name)
    if (index < 0) throw new Error(`FIRMS: ไม่มีคอลัมน์ ${name}`)
    return index
  }
  const [iLat, iLon, iDate, iTime, iConfidence] = ['latitude', 'longitude', 'acq_date', 'acq_time', 'confidence'].map(at)

  return rows.flatMap((row) => {
    const cells = row.split(',')
    const lat = Number(cells[iLat])
    const lon = Number(cells[iLon])
    const hhmm = cells[iTime]?.padStart(4, '0') ?? ''
    // acq_time เป็นเวลา UTC แบบ HHMM
    const measuredAt = Date.parse(`${cells[iDate]}T${hhmm.slice(0, 2)}:${hhmm.slice(2)}:00Z`)
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(measuredAt)) return []
    if (lat < BOUNDS.south || lat > BOUNDS.north || lon < BOUNDS.west || lon > BOUNDS.east) return []
    if (cells[iConfidence] === 'low' || now - measuredAt > WINDOW_MS || measuredAt > now) return []
    return [{ lat, lon, time: new Date(measuredAt).toISOString() }]
  })
}

async function loadSource({ satellite, url }, now) {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`FIRMS ${satellite} HTTP ${response.status}`)
  const updatedAt = Date.parse(response.headers.get('last-modified') ?? '')
  // ไฟล์ที่ไม่อัปเดตเกิน 24 ชม. (ดาวเทียมหยุดส่ง) ไม่นับเป็นแหล่งข้อมูล — ไม่งั้นจะดูเหมือน "ไม่พบจุด" ทั้งที่ไม่มีข้อมูล
  if (!Number.isFinite(updatedAt) || now - updatedAt > WINDOW_MS) throw new Error(`FIRMS ${satellite}: ไฟล์ไม่อัปเดต`)
  return { satellite, updatedAt, hotspots: parseHotspots(await response.text(), now) }
}

export async function handleHotspots() {
  const now = Date.now()
  const results = await Promise.allSettled(SOURCES.map((source) => loadSource(source, now)))
  results.forEach((result, i) => {
    if (result.status === 'rejected') console.warn(`โหลดจุดความร้อน ${SOURCES[i].satellite} ไม่สำเร็จ:`, result.reason?.message)
  })
  const loaded = results.filter((result) => result.status === 'fulfilled').map((result) => result.value)
  if (!loaded.length) return errorResponse('โหลดข้อมูลจุดความร้อนไม่ได้')

  return dataResponse(
    {
      // บอกเฉพาะดาวเทียมที่โหลดได้จริง — ถ้าโหลดได้ดวงเดียว หน้าเว็บจะเขียนแค่ดวงนั้น
      satellites: loaded.map((source) => source.satellite),
      updatedAt: new Date(Math.max(...loaded.map((source) => source.updatedAt))).toISOString(),
      hotspots: loaded.flatMap((source) => source.hotspots),
    },
    CACHE_SECONDS,
  )
}
