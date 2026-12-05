// LINE ส่งเหตุการณ์ของบอทมาที่นี่ (ตั้งเป็น Webhook URL ใน LINE Developers)
// https://fahprong.vercel.app/api/line-webhook
import { handleWebhook } from '../server/line/webhook.js'

export function POST(request) {
  return handleWebhook(request)
}
