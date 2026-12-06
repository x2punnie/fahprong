// ลมวัดจริงจากสถานีของกรมอุตุนิยมวิทยา — บริการ Weather3Hours (วัดทุก 3 ชม. ราว 120 สถานี)
// รายการบริการ: https://data.tmd.go.th/api/index1.php · หน่วยตามที่ระบุในไฟล์ XML: ทิศลม = องศา, ความเร็วลม = กม./ชม.
// บริการนี้อนุญาตให้เบราว์เซอร์เรียกได้เฉพาะเว็บของกรมอุตุฯ จึงดึงผ่านเซิร์ฟเวอร์
import { dataResponse, errorResponse } from './publicData.js'

const TMD_URL = 'https://data.tmd.go.th/api/Weather3Hours/V2/'
const TIMEOUT_MS = 15000
const CACHE_SECONDS = 30 * 60

/**
 * key อยู่ฝั่งเซิร์ฟเวอร์เท่านั้น ไม่ส่งไปหน้าเว็บและไม่เขียนลง log
 * ตั้ง TMD_UID / TMD_UKEY ใน Vercel ถ้าสมัคร key ของตัวเอง — ถ้าไม่ตั้ง ใช้ key สาธารณะที่กรมอุตุฯ แปะไว้ในหน้ารายการบริการ
 */
function tmdUrl() {
  const params = new URLSearchParams({
    uid: process.env.TMD_UID || 'api',
    ukey: process.env.TMD_UKEY || 'api12345',
    format: 'json',
  })
  return `${TMD_URL}?${params}`
}

function number(text) {
  const value = Number(text)
  return text !== '' && text != null && Number.isFinite(value) && value >= 0 ? value : null
}

/**
 * ข้อมูลดิบ → สถานีที่มีความเร็วลมและเวลาวัด
 * @returns {Array<{ id, name, province, lat, lon, time: string, speed: number, direction: number|null }>}
 *   time = เวลาวัด (ISO เวลาไทย), speed กม./ชม., direction = ทิศที่ลมพัดมา (องศา)
 */
export function parseWindStations(data) {
  return [data?.Stations?.Station ?? []].flat().flatMap((item) => {
    const obs = item?.Observation
    // DateTime ของกรมอุตุฯ เป็นเวลาไทย แบบ "MM/DD/YYYY HH:mm:ss"
    const match = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2}):\d{2}$/.exec(obs?.DateTime ?? '')
    const lat = Number(item?.Latitude)
    const lon = Number(item?.Longitude)
    const speed = number(obs?.WindSpeed)
    if (!match || speed === null || !Number.isFinite(lat) || !Number.isFinite(lon)) return []
    const [, month, day, year, hhmm] = match
    const direction = number(obs.WindDirection)
    return [
      {
        id: item.WmoStationNumber,
        name: String(item.StationNameThai ?? '').trim(),
        province: String(item.Province ?? '').trim(),
        lat,
        lon,
        time: `${year}-${month}-${day}T${hhmm}:00+07:00`,
        speed,
        direction: direction !== null && direction <= 360 ? direction : null,
      },
    ]
  })
}

export async function handleWind() {
  try {
    const response = await fetch(tmdUrl(), { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!response.ok) throw new Error(`TMD HTTP ${response.status}`)
    const stations = parseWindStations(await response.json())
    if (!stations.length) throw new Error('TMD: ไม่มีสถานีที่มีค่าลม')
    return dataResponse({ stations }, CACHE_SECONDS)
  } catch (error) {
    // เขียนแค่ข้อความ error (ไม่มี URL/key)
    console.warn('โหลดข้อมูลลมจากกรมอุตุฯ ไม่สำเร็จ:', error.message)
    return errorResponse('โหลดข้อมูลลมไม่ได้')
  }
}
