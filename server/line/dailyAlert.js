// แจ้งเตือนตอนเย็น (ตัวตั้งเวลาเรียกวันละครั้ง ราว 18:00 น.) — ส่งเฉพาะคนที่พรุ่งนี้มีเรื่องต้องระวัง
//   1) พรุ่งนี้เป็นวันแดง (เสี่ยงฝน) ตามเกณฑ์เดียวกับปฏิทิน
//   2) ค่าฝุ่นพยากรณ์ของพรุ่งนี้ (ตัวเลขเดียวกับในปฏิทิน) ถึงระดับ 4 ขึ้นไป
// ไม่มีเรื่อง = ไม่ส่ง เพื่อประหยัดโควตาข้อความ (แพ็กฟรี 300 ข้อความ/เดือน)
import { addDays, todayInBangkok } from '../../src/logic/dates.js'
import { getDayStatus } from '../../src/logic/dayStatus.js'
import { getPm25Level } from '../../src/logic/pm25Level.js'
import { loadForecast, pmOnDate } from './forecast.js'
import { LineApiError, pushMessages } from './lineApi.js'
import { alertCard } from './messages.js'
import { claimAlert, listUsers, releaseAlert } from './userStore.js'

const DUST_ALERT_LEVEL = 4
/** ดึงพยากรณ์พร้อมกันได้ไม่เกินกี่พื้นที่ (ไม่ยิง API ถี่เกินไป) */
const PARALLEL_AREAS = 4

/**
 * พรุ่งนี้ต้องเตือนไหม
 * @returns {{ day, rain: boolean, pm25: number|null } | null} null = ไม่ต้องเตือน
 */
export function alertReasons(weather, air, tomorrow) {
  const day = weather.daily.find((item) => item.date === tomorrow)
  if (!day) return null
  const rain = getDayStatus(day) === 'bad'
  const pm = pmOnDate(air, tomorrow)
  const level = getPm25Level(pm)
  const pm25 = level && level.level >= DUST_ALERT_LEVEL ? pm : null
  if (!rain && pm25 === null) return null
  return { day, rain, pm25 }
}

export async function runDailyAlert() {
  const tomorrow = addDays(todayInBangkok(), 1)
  const users = await listUsers()

  // คนที่อยู่จุดเดียวกัน (พิกัดปัดแล้วเท่ากัน) ดึงพยากรณ์ครั้งเดียว
  const areas = new Map()
  for (const user of users) {
    if (user.last_alert_on === tomorrow) continue
    const key = `${user.lat},${user.lon}`
    if (!areas.has(key)) areas.set(key, { lat: user.lat, lon: user.lon, users: [] })
    areas.get(key).users.push(user)
  }

  const summary = {
    tomorrow,
    users: users.length,
    areas: areas.size,
    sent: 0,
    noAlertNeeded: 0,
    failed: 0,
    areaErrors: 0,
    quotaExceeded: false,
  }
  const queue = [...areas.values()]
  const worker = async () => {
    while (queue.length) await alertArea(queue.shift(), tomorrow, summary)
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL_AREAS, queue.length) }, worker))
  return summary
}

async function alertArea(area, tomorrow, summary) {
  let reasons
  try {
    const { weather, air } = await loadForecast(area.lat, area.lon)
    reasons = alertReasons(weather, air, tomorrow)
  } catch (error) {
    summary.areaErrors += 1
    console.error(`ดึงพยากรณ์ของ ${area.lat},${area.lon} ไม่สำเร็จ`, error)
    return
  }
  if (!reasons) {
    summary.noAlertNeeded += area.users.length
    return
  }

  const messages = [alertCard(reasons.day, reasons)]
  for (const user of area.users) {
    // โควตาเดือนนี้หมดแล้ว → ไม่ต้องลองส่งคนที่เหลือ
    if (summary.quotaExceeded) {
      summary.failed += 1
      continue
    }
    try {
      // อีกรอบหนึ่งส่งให้คนนี้ไปแล้ว → ข้าม
      if (!(await claimAlert(user.user_id, tomorrow))) continue
    } catch (error) {
      summary.failed += 1
      console.error('จองการแจ้งเตือนไม่สำเร็จ', error)
      continue
    }
    try {
      await pushMessages(user.user_id, messages)
      summary.sent += 1
    } catch (error) {
      summary.failed += 1
      if (error instanceof LineApiError && error.isQuotaExceeded) summary.quotaExceeded = true
      console.error('ส่งแจ้งเตือนไม่สำเร็จ', error)
      await releaseAlert(user.user_id, tomorrow, user.last_alert_on).catch((releaseError) =>
        console.error('คืนสถานะการแจ้งเตือนไม่สำเร็จ', releaseError),
      )
    }
  }
}
