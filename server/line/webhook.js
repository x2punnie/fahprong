// รับเหตุการณ์จาก LINE (แอดเพื่อน / บล็อก / ส่งข้อความ / ส่งตำแหน่ง / กดปุ่มเลือก) แล้วตอบกลับ
// ตอบกลับทั้งหมดเป็น reply ไม่นับโควตาข้อความ
import { CROP_RULES, READINESS } from '../../src/data/cropRules.js'
import { findHarvestWindow } from '../../src/logic/harvestPlanner.js'
import { loadForecast } from './forecast.js'
import { isValidSignature, replyMessages } from './lineApi.js'
import {
  MENU,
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
} from './messages.js'
import { deleteUser, getUser, isLineUserId, saveLocation } from './userStore.js'

/** Web handler ของ Vercel Function: POST /api/line-webhook */
export async function handleWebhook(request) {
  const rawBody = Buffer.from(await request.arrayBuffer())
  const signature = request.headers.get('x-line-signature')
  if (!isValidSignature(rawBody, signature, process.env.LINE_CHANNEL_SECRET)) {
    return new Response('Invalid signature', { status: 401 })
  }

  let payload
  try {
    payload = JSON.parse(rawBody.toString('utf8'))
  } catch {
    return new Response('Bad request', { status: 400 })
  }

  // ปุ่ม "Verify" ใน LINE Developers ส่ง events ว่างมา → ตอบ 200 เฉยๆ
  const events = Array.isArray(payload?.events) ? payload.events : []
  await Promise.all(events.map(handleEvent))
  return new Response('OK', { status: 200 })
}

/** จัดการ 1 เหตุการณ์ — ไม่โยน error ออกไป (เหตุการณ์อื่นในชุดเดียวกันยังทำงานต่อได้) */
export async function handleEvent(event) {
  // ใช้กับแชท 1:1 เท่านั้น (ไม่ตอบในกลุ่ม)
  const userId = event?.source?.type === 'user' ? event.source.userId : null
  if (!isLineUserId(userId)) return
  // LINE ส่งเหตุการณ์เดิมซ้ำมาได้ถ้าเปิดการส่งซ้ำไว้ — ไม่ทำซ้ำ
  if (event.deliveryContext?.isRedelivery) return

  if (event.type === 'unfollow') {
    await deleteUser(userId).catch((error) => console.error('ลบผู้ใช้ไม่สำเร็จ', error))
    return
  }

  let messages
  try {
    messages = await respond(event, userId)
  } catch (error) {
    console.error('จัดการเหตุการณ์ LINE ไม่สำเร็จ', error)
    messages = [errorMessage()]
  }
  if (!messages?.length || !event.replyToken) return

  try {
    await replyMessages(event.replyToken, messages)
  } catch (error) {
    console.error('ตอบกลับ LINE ไม่สำเร็จ', error)
  }
}

/** @returns {Promise<Array|null>} ข้อความที่จะตอบ (null = ไม่ต้องตอบ) */
async function respond(event, userId) {
  if (event.type === 'follow') return welcomeMessages()
  if (event.type === 'postback') return respondPostback(event, userId)
  if (event.type !== 'message') return null

  const { message } = event
  if (message.type === 'location') return respondLocation(message, userId)
  if (message.type !== 'text') return [helpMessage()]

  const action = menuAction(message.text)
  if (action === 'location') return [changeLocationMessage()]
  if (!action) return [helpMessage()]

  const user = await getUser(userId)
  if (!user) return [askLocationMessage()]
  if (action === 'harvest') return [cropQuestion()]

  const forecast = await loadForecast(user.lat, user.lon, { withStations: action === 'dust' })
  return [action === 'dust' ? dustCard(forecast.reading) : weekCard(forecast.weather)]
}

const isValidCoord = (value, limit) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit

async function respondLocation(message, userId) {
  if (!isValidCoord(message.latitude, 90) || !isValidCoord(message.longitude, 180)) return [askLocationMessage()]
  await saveLocation(userId, message.latitude, message.longitude)
  try {
    const forecast = await loadForecast(message.latitude, message.longitude, { withStations: true })
    return [locationSavedMessage(), todayCard(forecast.weather, forecast.reading)]
  } catch (error) {
    // บันทึกตำแหน่งได้แล้ว แต่ดึงอากาศไม่ได้ → บอกทั้งสองอย่าง
    console.error('ดึงข้อมูลอากาศไม่สำเร็จ', error)
    return [locationSavedMessage(), errorMessage()]
  }
}

/** แปลงข้อความเป็นคำสั่ง — ตรงกับปุ่มเมนู หรือพิมพ์เองที่มีคำสำคัญ */
export function menuAction(rawText) {
  const value = String(rawText ?? '').trim()
  if (value === MENU.week) return 'week'
  if (value === MENU.dust) return 'dust'
  if (value === MENU.harvest) return 'harvest'
  if (value === MENU.location) return 'location'
  if (value.includes('ฝุ่น')) return 'dust'
  if (value.includes('เก็บเกี่ยว')) return 'harvest'
  if (value.includes('ตำแหน่ง')) return 'location'
  if (value.includes('อากาศ') || value.includes('ฝน')) return 'week'
  return null
}

/** ปุ่มเลือกพืช (crop=rice) → ถามความพร้อม / ปุ่มความพร้อม (crop=rice&ready=ready) → การ์ดผล */
async function respondPostback(event, userId) {
  const params = new URLSearchParams(String(event.postback?.data ?? ''))
  const crop = CROP_RULES.find((item) => item.id === params.get('crop'))
  if (!crop) return [helpMessage()]

  const readyId = params.get('ready')
  if (readyId === null) return [readinessQuestion(crop)]
  const readiness = READINESS.find((item) => item.id === readyId)
  if (!readiness) return [helpMessage()]

  const user = await getUser(userId)
  if (!user) return [askLocationMessage()]

  const { weather } = await loadForecast(user.lat, user.lon)
  const result = findHarvestWindow(weather.daily, {
    requiredDays: crop.requiredDays,
    startIndex: readiness.startIndex,
  })
  return [harvestCard(result, crop, readiness)]
}
