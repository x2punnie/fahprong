// ให้ LINE ตรวจการ์ดทุกแบบของบอทว่าถูกต้องตามรูปแบบที่ LINE รับ (ไม่ได้ส่งหาใคร ไม่นับโควตา)
// ใช้ข้อมูลอากาศจริงของกรุงเทพฯ และเชียงใหม่
// node --env-file=.env.local scripts/line/check-messages.mjs
import { CROP_RULES, READINESS } from '../../src/data/cropRules.js'
import { findHarvestWindow } from '../../src/logic/harvestPlanner.js'
import { loadForecast } from '../../server/line/forecast.js'
import {
  alertCard,
  askLocationMessage,
  changeLocationMessage,
  cropQuestion,
  dustCard,
  errorMessage,
  harvestCard,
  helpMessage,
  locationSavedMessage,
  readinessQuestion,
  todayCard,
  weekCard,
  welcomeMessages,
} from '../../server/line/messages.js'

const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
if (!token) {
  console.error('ไม่พบ LINE_CHANNEL_ACCESS_TOKEN — ใส่ไว้ในไฟล์ .env.local แล้วรันด้วย node --env-file=.env.local ...')
  process.exit(1)
}

const bangkok = await loadForecast(13.76, 100.5, { withStations: true })
const chiangMai = await loadForecast(18.79, 98.99, { withStations: true })
const tomorrow = bangkok.weather.daily[1]
const neverGood = { ...bangkok.weather, daily: bangkok.weather.daily.map((day) => ({ ...day, rainChance: 90 })) }

const samples = {
  welcome: welcomeMessages(),
  askLocation: [askLocationMessage(), changeLocationMessage(), locationSavedMessage()],
  helpAndError: [helpMessage(), errorMessage()],
  today: [todayCard(bangkok.weather, bangkok.reading), todayCard(chiangMai.weather, null)],
  week: [weekCard(bangkok.weather), weekCard(chiangMai.weather)],
  dust: [
    dustCard(bangkok.reading),
    dustCard(chiangMai.reading),
    dustCard({ kind: 'estimate', pm25: 80, time: '18:00', reason: 'far' }),
    dustCard({ kind: 'none', pm25: null }),
  ],
  questions: [cropQuestion(), ...CROP_RULES.map(readinessQuestion)],
  harvest: CROP_RULES.flatMap((crop) =>
    READINESS.map((readiness) =>
      harvestCard(
        findHarvestWindow(bangkok.weather.daily, { requiredDays: crop.requiredDays, startIndex: readiness.startIndex }),
        crop,
        readiness,
      ),
    ),
  ),
  harvestNotFound: [
    harvestCard(findHarvestWindow(neverGood.daily, { requiredDays: 3, startIndex: 0 }), CROP_RULES[0], READINESS[0]),
  ],
  alerts: [
    alertCard(tomorrow, { rain: true, pm25: null }),
    alertCard(tomorrow, { rain: false, pm25: 60 }),
    alertCard(tomorrow, { rain: true, pm25: 90 }),
  ],
}

let failed = 0
for (const [name, messages] of Object.entries(samples)) {
  // ตรวจได้ครั้งละไม่เกิน 5 ข้อความ
  for (let i = 0; i < messages.length; i += 5) {
    const batch = messages.slice(i, i + 5)
    const response = await fetch('https://api.line.me/v2/bot/message/validate/reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ messages: batch }),
    })
    if (response.ok) console.log(`ผ่าน  ${name} (${batch.length} ข้อความ)`)
    else {
      failed += 1
      console.log(`ไม่ผ่าน ${name}: HTTP ${response.status} ${await response.text()}`)
    }
  }
}
console.log(failed ? `\nมี ${failed} ชุดไม่ผ่าน` : '\nผ่านทุกชุด')
process.exit(failed ? 1 : 0)
