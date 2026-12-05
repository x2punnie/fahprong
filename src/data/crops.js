// ชนิดพืชสำหรับหน้าเว็บ = ข้อมูลจาก cropRules.js + ไอคอน
// (ตัวเลขและข้อความของพืชแก้ที่ cropRules.js ที่เดียว LINE bot ใช้ชุดเดียวกัน)
import { Sprout, Wheat } from 'lucide-react'
import { CornIcon, SugarcaneIcon } from '../components/CropIcons.jsx'
import { CROP_RULES, READINESS } from './cropRules.js'

const CROP_ICONS = {
  rice: Wheat,
  corn: CornIcon,
  sugarcane: SugarcaneIcon,
  other: Sprout,
}

export const CROPS = CROP_RULES.map((crop) => ({ ...crop, Icon: CROP_ICONS[crop.id] }))

export { READINESS }

export function findCrop(cropId) {
  return CROPS.find((crop) => crop.id === cropId) ?? CROPS[0]
}

export function findReadiness(readinessId) {
  return READINESS.find((item) => item.id === readinessId) ?? READINESS[0]
}
