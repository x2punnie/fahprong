// ดึงข้อมูลอากาศ + ค่าฝุ่นของจุดเดียว ด้วยโค้ดชุดเดียวกับหน้าเว็บ (ตัวเลขในบอทจึงตรงกับในเว็บ)
// ต่างจากเว็บข้อเดียว: ถ้าดึงพยากรณ์อากาศไม่ได้ จะไม่ใช้ข้อมูลตัวอย่าง แต่โยน error ให้บอทบอกว่า "ดึงข้อมูลไม่ได้"
import { fetchStations, nearestStation } from '../../src/api/air4thai.js'
import { fetchAirQuality } from '../../src/api/airQuality.js'
import { fetchWeather } from '../../src/api/weather.js'
import { pickPmReading } from '../../src/logic/pmReading.js'
import { isMissingIssuerError, learnMissingIssuer, trustExtraCertificates } from './extraCa.js'

// เว็บ Air4Thai ส่งใบรับรองไม่ครบ → เพิ่มใบที่ขาดก่อน ไม่งั้นบนเซิร์ฟเวอร์ดึงค่าฝุ่นวัดจริงไม่ได้ (ดู extraCa.js)
trustExtraCertificates()
// ต้องตรงกับโดเมนใน AIR4THAI_URL (src/api/air4thai.js)
const AIR4THAI_HOST = 'air4thai.com'

const REQUEST_TIMEOUT_MS = 8000
// ค่าฝุ่นโหลดไม่ได้ → ไม่มีค่า (ไม่ใช้ตัวเลขตัวอย่าง) เหมือนหน้าเว็บ
const EMPTY_AIR = { current: { time: null, pm25: null, pm10: null }, avg24h: { pm25: null, pm10: null }, daily: [] }

/**
 * @param {{ withStations?: boolean }} options ดึงค่าฝุ่นวัดจริงจากสถานีด้วยไหม (ใช้กับค่าฝุ่น "วันนี้")
 * @returns {Promise<{ weather, air, reading: object|null }>} reading = ค่าฝุ่นวันนี้ (null ถ้าไม่ได้ขอ)
 */
export async function loadForecast(lat, lon, { withStations = false } = {}) {
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const [weather, air, stations] = await Promise.allSettled([
    fetchWeather(lat, lon, { signal }),
    fetchAirQuality(lat, lon, { signal }),
    withStations ? fetchStationsTrusted({ signal }) : Promise.resolve(null),
  ])

  if (weather.status === 'rejected') throw weather.reason
  if (air.status === 'rejected') console.warn('ดึงค่าฝุ่น (Open-Meteo) ไม่สำเร็จ', air.reason)
  if (stations.status === 'rejected') console.warn('ดึงค่าฝุ่น (Air4Thai) ไม่สำเร็จ', stations.reason)

  const airValue = air.status === 'fulfilled' ? air.value : EMPTY_AIR
  let reading = null
  if (withStations) {
    const live = stations.status === 'fulfilled' ? nearestStation(stations.value, lat, lon) : null
    reading = pickPmReading({
      live,
      air: airValue,
      stationsStatus: stations.status === 'fulfilled' ? 'ready' : 'error',
    })
  }

  return { weather: weather.value, air: airValue, reading }
}

/** ดึงสถานี Air4Thai — ถ้าพังเพราะเว็บส่งใบรับรองตัวกลางไม่ครบ จะหาใบที่ขาดเองแล้วลองใหม่ 1 ครั้ง */
async function fetchStationsTrusted(options) {
  try {
    return await fetchStations(options)
  } catch (error) {
    if (!isMissingIssuerError(error) || !(await learnMissingIssuer(AIR4THAI_HOST))) throw error
    return fetchStations(options)
  }
}

/** ค่าฝุ่นพยากรณ์ของวันที่ date (ตัวเลขเดียวกับในปฏิทิน) หรือ null */
export function pmOnDate(air, date) {
  return air.daily.find((day) => day.date === date)?.pm25 ?? null
}
