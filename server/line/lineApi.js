// คุยกับ LINE Messaging API: ตรวจลายเซ็น webhook, ตอบกลับ (reply), ส่งหาเอง (push)
// reply = ตอบข้อความที่ผู้ใช้ส่งมา ไม่นับโควตา / push = บอทส่งเอง นับโควตา (แพ็กฟรีในไทย 300 ข้อความ/เดือน)
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'

const LINE_API = 'https://api.line.me/v2/bot'
const REQUEST_TIMEOUT_MS = 10000

export class LineApiError extends Error {
  constructor(status, body) {
    super(`LINE API HTTP ${status}: ${body}`)
    this.status = status
    this.body = body
  }

  /** โควตาข้อความ push ของเดือนนี้หมดแล้ว */
  get isQuotaExceeded() {
    return this.status === 429 && /monthly limit/i.test(this.body)
  }
}

/** ลายเซ็นใน header x-line-signature = base64(HMAC-SHA256(channel secret, body ดิบ)) */
export function isValidSignature(rawBody, signature, channelSecret) {
  if (!signature || !channelSecret) return false
  const expected = createHmac('sha256', channelSecret).update(rawBody).digest()
  const given = Buffer.from(signature, 'base64')
  return given.length === expected.length && timingSafeEqual(given, expected)
}

async function callLine(path, body, headers = {}) {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  if (!token) throw new Error('ยังไม่ได้ตั้งค่า LINE_CHANNEL_ACCESS_TOKEN')
  const response = await fetch(`${LINE_API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!response.ok) throw new LineApiError(response.status, await response.text())
}

/** ตอบกลับ (ไม่นับโควตา) — replyToken ใช้ได้ครั้งเดียว ส่งได้สูงสุด 5 ข้อความ */
export function replyMessages(replyToken, messages) {
  return callLine('/message/reply', { replyToken, messages })
}

/** ส่งหาผู้ใช้เอง (นับโควตา) — retry key กัน LINE ส่งซ้ำถ้าเราต้องยิงคำขอเดิมอีกรอบ */
export function pushMessages(userId, messages) {
  return callLine('/message/push', { to: userId, messages }, { 'X-Line-Retry-Key': randomUUID() })
}
