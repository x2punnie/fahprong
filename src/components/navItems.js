import { CalendarDays, House, Recycle, Wheat, Wind } from 'lucide-react'

// เมนูหลัก 5 เมนู (ใช้ทั้งแถบด้านข้างบนคอม และแถบด้านล่างบนมือถือ)
// label = ชื่อเต็ม (แถบด้านข้าง), shortLabel = ชื่อสั้นให้พอดีช่องบนมือถือ
export const NAV_ITEMS = [
  { id: 'home', label: 'หน้าหลัก', shortLabel: 'หน้าหลัก', Icon: House },
  { id: 'calendar', label: 'ปฏิทินอากาศ', shortLabel: 'ปฏิทิน', Icon: CalendarDays },
  { id: 'harvest', label: 'วางแผนเก็บเกี่ยว', shortLabel: 'เก็บเกี่ยว', Icon: Wheat },
  { id: 'noburn', label: 'จัดการโดยไม่เผา', shortLabel: 'ไม่เผา', Icon: Recycle },
  { id: 'air', label: 'คุณภาพอากาศ', shortLabel: 'ค่าฝุ่น', Icon: Wind },
]
