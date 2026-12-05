// ชนิดพืช และจำนวน "วันอากาศดีติดกัน" ที่ต้องใช้ (ตกลงกันไว้ 2026-12-05)
// steps = งานของแต่ละวันในช่วงที่แนะนำ (จำนวนเท่ากับ requiredDays)
import { Sprout, Wheat } from 'lucide-react'
import { CornIcon, SugarcaneIcon } from '../components/CropIcons.jsx'

export const CROPS = [
  {
    id: 'rice',
    name: 'ข้าว',
    Icon: Wheat,
    requiredDays: 3,
    steps: ['เกี่ยวข้าว', 'ตากข้าว', 'ตากข้าว'],
    residue: 'ฟางและตอซังข้าว',
  },
  {
    id: 'corn',
    name: 'ข้าวโพด',
    Icon: CornIcon,
    requiredDays: 3,
    steps: ['เก็บข้าวโพด', 'ตากข้าวโพด', 'ตากข้าวโพด'],
    residue: 'ต้น ใบ และซังข้าวโพด',
  },
  {
    id: 'sugarcane',
    name: 'อ้อย',
    Icon: SugarcaneIcon,
    requiredDays: 2,
    steps: ['ตัดอ้อยสด', 'ตัดอ้อยสดและขนส่งเข้าโรงงาน'],
    residue: 'ใบและยอดอ้อย',
  },
  {
    id: 'other',
    name: 'อื่นๆ',
    Icon: Sprout,
    requiredDays: 2,
    steps: ['เก็บเกี่ยว', 'ตากผลผลิต'],
    residue: 'เศษพืชหลังเก็บเกี่ยว',
  },
]

// ความพร้อมของผลผลิต → เริ่มหาช่วงวันจากวันที่เท่าไรในพยากรณ์ (index 0 = วันนี้)
export const READINESS = [
  { id: 'ready', label: 'พร้อมเก็บแล้ว', hint: 'หาวันที่เหมาะตั้งแต่วันนี้', startIndex: 0 },
  {
    id: 'week',
    label: 'อีกประมาณ 1 สัปดาห์',
    hint: 'หาวันที่เหมาะในสัปดาห์หน้า (วันที่ 8–14)',
    startIndex: 7,
  },
]

export function findCrop(cropId) {
  return CROPS.find((crop) => crop.id === cropId) ?? CROPS[0]
}

export function findReadiness(readinessId) {
  return READINESS.find((item) => item.id === readinessId) ?? READINESS[0]
}
