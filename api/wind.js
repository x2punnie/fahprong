// ลมวัดจริงของทุกสถานีกรมอุตุนิยมวิทยา — หน้าแรกเรียกใช้ (เลือกสถานีใกล้สุดฝั่งเว็บ ไม่ต้องส่งตำแหน่งผู้ใช้มา)
// https://fahprong.vercel.app/api/wind
import { handleWind } from '../server/wind.js'

export function GET() {
  return handleWind()
}
