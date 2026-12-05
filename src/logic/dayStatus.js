// สีสถานะของแต่ละวัน (เกณฑ์ที่ตกลงกันไว้ 2026-12-05)
// เขียว (เหมาะ)  : โอกาสฝน < 30%  และ ปริมาณฝน < 1 มม.
// เหลือง (ระวัง) : โอกาสฝน 30–59% หรือ ปริมาณฝน 1–5 มม.
// แดง (เสี่ยง)   : โอกาสฝน ≥ 60%  หรือ ปริมาณฝน > 5 มม.
// หมายเหตุ: ระบบนี้ไม่มีสถานะ "วันเผา" — แนะนำเฉพาะการเก็บเกี่ยวและตากผลผลิตเท่านั้น
// ทุกสถานะมีไอคอนกำกับ ไม่ได้บอกด้วยสีอย่างเดียว (คนตาบอดสีก็แยกได้)
import { CircleCheck, CloudRain, TriangleAlert } from 'lucide-react'

export const DAY_STATUS = {
  good: {
    key: 'good',
    Icon: CircleCheck,
    label: 'เหมาะเก็บเกี่ยว / ตากผลผลิต',
    shortLabel: 'เหมาะเก็บเกี่ยว',
    badgeClass: 'bg-green-700 text-white',
    borderClass: 'border-green-700',
    stripClass: 'bg-green-600',
  },
  watch: {
    key: 'watch',
    Icon: TriangleAlert,
    label: 'ระวังฝน ควรเตรียมผ้าใบคลุม',
    shortLabel: 'ระวังฝน',
    badgeClass: 'bg-amber-400 text-black',
    borderClass: 'border-amber-500',
    stripClass: 'bg-amber-400',
  },
  bad: {
    key: 'bad',
    Icon: CloudRain,
    label: 'เสี่ยงฝน ไม่ควรเก็บเกี่ยว / ตาก',
    shortLabel: 'เสี่ยงฝน',
    badgeClass: 'bg-red-700 text-white',
    borderClass: 'border-red-700',
    stripClass: 'bg-red-600',
  },
}

const isNumber = (value) => typeof value === 'number' && !Number.isNaN(value)

/** @returns {'good'|'watch'|'bad'} */
export function getDayStatus(day) {
  const chance = isNumber(day?.rainChance) ? day.rainChance : null
  const rain = isNumber(day?.rainSum) ? day.rainSum : null

  if ((chance !== null && chance >= 60) || (rain !== null && rain > 5)) return 'bad'
  if ((chance !== null && chance >= 30) || (rain !== null && rain >= 1)) return 'watch'
  // ข้อมูลไม่ครบ ยืนยันไม่ได้ว่าอากาศดี จึงให้เป็น "ระวัง" ไว้ก่อน
  if (chance === null || rain === null) return 'watch'
  return 'good'
}
