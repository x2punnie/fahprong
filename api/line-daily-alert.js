// ตัวตั้งเวลาของ Vercel (vercel.json → schedules) เรียกที่นี่ทุกวันราว 18:00 น. เวลาไทย
// เป็นลิงก์สาธารณะ จึงต้องมีรหัสลับ CRON_SECRET ตรงกันเท่านั้นถึงจะทำงาน
import { runDailyAlert } from '../server/line/dailyAlert.js'

export async function GET(request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  const summary = await runDailyAlert()
  console.log('แจ้งเตือนรายวัน', JSON.stringify(summary))
  return Response.json(summary)
}
