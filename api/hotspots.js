// จุดความร้อนจากดาวเทียม (NASA FIRMS) 24 ชม.ล่าสุดในประเทศไทย — หน้าแผนที่ค่าฝุ่นเรียกใช้
// https://fahprong.vercel.app/api/hotspots
import { handleHotspots } from '../server/hotspots.js'

export function GET() {
  return handleHotspots()
}
