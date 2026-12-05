// ข้อมูลตัวอย่าง (Mock Data) — ใช้เฉพาะตอนเชื่อมต่อ API ไม่ได้ ไม่ใช่ข้อมูลจริง
// วันที่คำนวณจาก "วันนี้" เสมอ เพื่อให้ปฏิทินแสดงวันถูกต้องตอนนำเสนอ
import { addDays, todayInBangkok } from '../logic/dates.js'

// [weatherCode, tempMax, tempMin, rainChance %, rainSum มม., humidity %]
const SAMPLE_DAYS = [
  [1, 31, 19, 10, 0, 62],
  [2, 32, 20, 20, 0, 60],
  [63, 29, 21, 65, 8.2, 82],
  [80, 30, 21, 40, 2.1, 75],
  [1, 31, 20, 15, 0, 64],
  [0, 32, 19, 5, 0, 58],
  [0, 32, 19, 10, 0, 57],
  [2, 31, 20, 25, 0.4, 63],
  [61, 29, 21, 55, 4, 78],
  [95, 28, 22, 70, 12, 85],
  [3, 30, 21, 30, 1.2, 72],
  [1, 31, 20, 10, 0, 60],
  [0, 32, 19, 5, 0, 56],
  [1, 32, 19, 10, 0, 58],
]

// ค่าฝุ่นรายวัน (มีแค่ 5 วันแรก เหมือนข้อมูลจริงที่พยากรณ์ฝุ่นได้ไม่กี่วัน)
const SAMPLE_PM25_DAILY = [32.4, 28.1, 41.6, 36.2, 22.5]

export function createMockWeather() {
  const today = todayInBangkok()
  return {
    current: { time: `${today}T09:00`, temperature: 28, humidity: 60, weatherCode: 1 },
    daily: SAMPLE_DAYS.map(([weatherCode, tempMax, tempMin, rainChance, rainSum, humidity], i) => ({
      date: addDays(today, i),
      weatherCode,
      tempMax,
      tempMin,
      rainChance,
      rainSum,
      humidity,
    })),
  }
}

export function createMockAir() {
  const today = todayInBangkok()
  return {
    current: { time: `${today}T09:00`, pm25: 30.2, pm10: 44.8 },
    avg24h: { pm25: 32.4, pm10: 46.1 },
    daily: SAMPLE_PM25_DAILY.map((pm25, i) => ({ date: addDays(today, i), pm25 })),
  }
}
