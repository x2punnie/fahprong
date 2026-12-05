// หาช่วงวันเก็บเกี่ยว + ตากผลผลิต
// เลือก "ช่วงแรกสุด" ที่มีวันสีเขียวติดกันครบตามจำนวนวันของพืช (ตกลงกันไว้ 2026-12-05)
import { getDayStatus } from './dayStatus.js'

/**
 * @param {Array} daily พยากรณ์รายวัน (index 0 = วันนี้)
 * @param {{ requiredDays: number, startIndex: number }} options
 * @returns {{ found: true, startIndex: number, days: Array } | { found: false }}
 */
export function findHarvestWindow(daily, { requiredDays, startIndex }) {
  for (let i = Math.max(0, startIndex); i + requiredDays <= daily.length; i++) {
    const days = daily.slice(i, i + requiredDays)
    if (days.every((day) => getDayStatus(day) === 'good')) {
      return { found: true, startIndex: i, days }
    }
  }
  return { found: false }
}
