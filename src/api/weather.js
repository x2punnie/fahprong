// พยากรณ์อากาศ 14 วันจาก Open-Meteo Weather API
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'

const DAILY_VARIABLES = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_probability_max',
  'precipitation_sum',
  'relative_humidity_2m_mean',
]

/**
 * @returns {Promise<{
 *   current: { time: string|null, temperature: number|null, humidity: number|null, weatherCode: number|null,
 *              windSpeed: number|null, windDirection: number|null },  (ลม: กม./ชม., ทิศที่ลมพัดมา องศา — ค่าจากแบบจำลอง)
 *   daily: Array<{ date: string, weatherCode: number, tempMax: number, tempMin: number,
 *                  rainChance: number, rainSum: number, humidity: number }>
 * }>}
 */
export async function fetchWeather(latitude, longitude, { signal } = {}) {
  const params = new URLSearchParams({
    // ปัดพิกัดเหลือ 2 ตำแหน่ง (~1 กม.) ละเอียดพอสำหรับพยากรณ์ และไม่ส่งพิกัดละเอียดเกินจำเป็น
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    timezone: 'Asia/Bangkok',
    forecast_days: '14',
    current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m',
    daily: DAILY_VARIABLES.join(','),
  })

  const response = await fetch(`${FORECAST_URL}?${params}`, { signal })
  if (!response.ok) throw new Error(`Weather API HTTP ${response.status}`)
  const data = await response.json()

  const daily = data.daily
  if (!daily?.time?.length) throw new Error('Weather API: ไม่มีข้อมูลรายวัน')

  return {
    current: {
      time: data.current?.time ?? null,
      temperature: data.current?.temperature_2m ?? null,
      humidity: data.current?.relative_humidity_2m ?? null,
      weatherCode: data.current?.weather_code ?? null,
      windSpeed: data.current?.wind_speed_10m ?? null,
      windDirection: data.current?.wind_direction_10m ?? null,
    },
    daily: daily.time.map((date, i) => ({
      date,
      weatherCode: daily.weather_code[i],
      tempMax: daily.temperature_2m_max[i],
      tempMin: daily.temperature_2m_min[i],
      rainChance: daily.precipitation_probability_max[i],
      rainSum: daily.precipitation_sum[i],
      humidity: daily.relative_humidity_2m_mean[i],
    })),
  }
}
