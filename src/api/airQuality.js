// ค่าฝุ่น PM2.5 / PM10 จาก Open-Meteo Air Quality API
// - API ให้พยากรณ์ได้สูงสุด 7 วัน (ในทางปฏิบัติมีค่าจริงประมาณ 5 วัน วันที่เหลือเป็นค่าว่าง)
// - เกณฑ์ของกรมควบคุมมลพิษใช้ "ค่าเฉลี่ย 24 ชั่วโมง" จึงคำนวณเฉลี่ยจากข้อมูลรายชั่วโมง
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality'

// ต้องมีข้อมูลอย่างน้อย 18 จาก 24 ชั่วโมง (75%) จึงจะคิดค่าเฉลี่ย ไม่งั้นถือว่าไม่มีข้อมูล
const MIN_HOURS_FOR_AVERAGE = 18

function average(values) {
  const numbers = values.filter((v) => typeof v === 'number' && !Number.isNaN(v))
  if (numbers.length < MIN_HOURS_FOR_AVERAGE) return null
  const mean = numbers.reduce((sum, v) => sum + v, 0) / numbers.length
  return Math.round(mean * 10) / 10
}

/** ชั่วโมงล่าสุดที่ไม่เกิน "ตอนนี้" (เวลาเป็นข้อความ ISO รูปแบบเดียวกัน จึงเทียบกันตรงๆ ได้) */
function latestHourIndex(times, nowTime) {
  let index = -1
  times.forEach((time, i) => {
    if (time <= nowTime) index = i
  })
  return index
}

/** ค่าเฉลี่ย 24 ชม. ย้อนหลังจากชั่วโมง nowIndex */
const last24hAverage = (values, nowIndex) => average(values.slice(Math.max(0, nowIndex - 23), nowIndex + 1))

/**
 * @returns {Promise<{
 *   current: { time: string, pm25: number|null, pm10: number|null },
 *   avg24h: { pm25: number|null, pm10: number|null },
 *   daily: Array<{ date: string, pm25: number|null }>
 * }>}
 */
export async function fetchAirQuality(latitude, longitude, { signal } = {}) {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    timezone: 'Asia/Bangkok',
    past_days: '1',
    forecast_days: '7',
    current: 'pm2_5,pm10',
    hourly: 'pm2_5,pm10',
  })

  const response = await fetch(`${AIR_QUALITY_URL}?${params}`, { signal })
  if (!response.ok) throw new Error(`Air Quality API HTTP ${response.status}`)
  const data = await response.json()

  const hourly = data.hourly
  const nowTime = data.current?.time
  if (!hourly?.time?.length || !nowTime) throw new Error('Air Quality API: ข้อมูลไม่ครบ')

  const nowIndex = latestHourIndex(hourly.time, nowTime)
  if (nowIndex < 0) throw new Error('Air Quality API: ไม่พบข้อมูลชั่วโมงปัจจุบัน')

  const avg24h = {
    pm25: last24hAverage(hourly.pm2_5, nowIndex),
    pm10: last24hAverage(hourly.pm10, nowIndex),
  }

  // ค่าเฉลี่ยรายวัน ตั้งแต่วันนี้เป็นต้นไป (ใช้ในปฏิทิน)
  const today = nowTime.slice(0, 10)
  const valuesByDate = new Map()
  hourly.time.forEach((time, i) => {
    const date = time.slice(0, 10)
    if (date < today) return
    if (!valuesByDate.has(date)) valuesByDate.set(date, [])
    valuesByDate.get(date).push(hourly.pm2_5[i])
  })
  const daily = [...valuesByDate].map(([date, values]) => ({ date, pm25: average(values) }))

  return {
    current: { time: nowTime, pm25: data.current.pm2_5 ?? null, pm10: data.current.pm10 ?? null },
    avg24h,
    daily,
  }
}

/**
 * ค่าฝุ่น PM2.5 เฉลี่ย 24 ชม. ล่าสุด ของหลายจุดในการขอครั้งเดียว (ใช้กับแผนที่รายจังหวัด)
 * @param {Array<{lat:number, lon:number}>} points
 * @returns {Promise<Array<number|null>>} เรียงตามลำดับของ points
 */
export async function fetchPm25Averages(points, { signal } = {}) {
  const params = new URLSearchParams({
    latitude: points.map((point) => point.lat.toFixed(2)).join(','),
    longitude: points.map((point) => point.lon.toFixed(2)).join(','),
    timezone: 'Asia/Bangkok',
    past_days: '1',
    forecast_days: '1',
    current: 'pm2_5',
    hourly: 'pm2_5',
  })

  const response = await fetch(`${AIR_QUALITY_URL}?${params}`, { signal })
  if (!response.ok) throw new Error(`Air Quality API HTTP ${response.status}`)
  const data = await response.json()
  // ขอหลายจุด → API ตอบเป็นรายการ เรียงตามลำดับที่ขอ
  const list = Array.isArray(data) ? data : [data]
  if (list.length !== points.length) throw new Error('Air Quality API: จำนวนจุดไม่ตรงกับที่ขอ')

  return list.map((item) => {
    const times = item.hourly?.time
    const nowTime = item.current?.time
    if (!times?.length || !nowTime) return null
    const nowIndex = latestHourIndex(times, nowTime)
    return nowIndex < 0 ? null : last24hAverage(item.hourly.pm2_5, nowIndex)
  })
}
