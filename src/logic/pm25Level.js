// ระดับค่าฝุ่น PM2.5 ตามเกณฑ์กรมควบคุมมลพิษ (ค่าเฉลี่ย 24 ชม., ใช้ตั้งแต่ 1 มิ.ย. 2566)
// 0–15 ดีมาก · 15.1–25 ดี · 25.1–37.5 ปานกลาง · 37.6–75 เริ่มมีผลกระทบ · >75 มีผลกระทบ

export const PM25_UNIT = 'มคก./ลบ.ม.'

export const PM25_LEVELS = [
  {
    level: 1,
    min: 0,
    max: 15,
    range: '0 – 15',
    label: 'ดีมาก',
    color: '#3bccff',
    general: 'อากาศดีมาก ทำงานในไร่นาและกิจกรรมกลางแจ้งได้ตามปกติ',
    sensitive: 'ทำกิจกรรมกลางแจ้งได้ตามปกติ',
    homeLine: 'ค่าฝุ่นอยู่ในระดับดีมาก ทำงานกลางแจ้งได้ตามปกติ',
  },
  {
    level: 2,
    min: 15,
    max: 25,
    range: '15.1 – 25',
    label: 'ดี',
    color: '#92d050',
    general: 'อากาศดี ทำงานกลางแจ้งได้ตามปกติ',
    sensitive: 'ทำกิจกรรมกลางแจ้งได้ตามปกติ',
    homeLine: 'ค่าฝุ่นอยู่ในระดับดี ทำงานกลางแจ้งได้ตามปกติ',
  },
  {
    level: 3,
    min: 25,
    max: 37.5,
    range: '25.1 – 37.5',
    label: 'ปานกลาง',
    color: '#ffff00',
    general: 'ทำงานกลางแจ้งได้ตามปกติ',
    sensitive: 'ถ้ามีอาการไอ หายใจลำบาก หรือแสบตา ควรลดเวลาทำงานกลางแจ้ง',
    homeLine: 'ค่าฝุ่นอยู่ในระดับปานกลาง ถ้ามีอาการไอหรือแสบตา ควรลดเวลาทำงานกลางแจ้ง',
  },
  {
    level: 4,
    min: 37.5,
    max: 75,
    range: '37.6 – 75',
    label: 'เริ่มมีผลกระทบต่อสุขภาพ',
    color: '#ffa200',
    general:
      'ควรเฝ้าระวังสุขภาพ ถ้ามีอาการไอ หายใจลำบาก หรือแสบตา ควรลดเวลาทำงานกลางแจ้ง หรือสวมหน้ากากกันฝุ่น N95',
    sensitive: 'ควรลดเวลาทำงานกลางแจ้ง และสวมหน้ากากกันฝุ่น N95 ถ้ามีอาการผิดปกติ ควรปรึกษาแพทย์',
    homeLine: 'ค่าฝุ่นเริ่มมีผลกระทบต่อสุขภาพ ควรสวมหน้ากากกันฝุ่น N95 เมื่อทำงานกลางแจ้ง',
  },
  {
    level: 5,
    min: 75,
    max: Infinity,
    range: 'มากกว่า 75',
    label: 'มีผลกระทบต่อสุขภาพ',
    color: '#f04646',
    general: 'ทุกคนควรหลีกเลี่ยงการทำงานกลางแจ้ง ถ้าจำเป็นต้องออกไป ให้สวมหน้ากากกันฝุ่น N95',
    sensitive: 'ควรอยู่ในบ้าน ปิดประตูหน้าต่าง ถ้ามีอาการผิดปกติ ควรรีบไปพบแพทย์',
    homeLine: 'ค่าฝุ่นสูงมาก ควรหลีกเลี่ยงการทำงานกลางแจ้ง',
  },
]

const isNumber = (value) => typeof value === 'number' && !Number.isNaN(value)

/** ปัดเป็นทศนิยม 1 ตำแหน่งก่อนเทียบเกณฑ์ (เกณฑ์ใช้ทศนิยม 1 ตำแหน่ง เช่น 15.1, 37.6) */
function roundPm(value) {
  return Math.round(value * 10) / 10
}

/** คืนระดับค่าฝุ่น หรือ null ถ้าไม่มีข้อมูล */
export function getPm25Level(value) {
  if (!isNumber(value)) return null
  const rounded = roundPm(value)
  return PM25_LEVELS.find((level) => rounded <= level.max) ?? PM25_LEVELS.at(-1)
}

// ตำแหน่งบนแถบสี (0–100%) — แบ่ง 5 ช่องเท่ากัน ช่องสุดท้ายนับถึง 150 มคก./ลบ.ม.
const GAUGE_TOP = 150

export function pm25GaugePercent(value) {
  const level = getPm25Level(value)
  if (!level) return null
  const upper = level.max === Infinity ? GAUGE_TOP : level.max
  const within = Math.min(Math.max((roundPm(value) - level.min) / (upper - level.min), 0), 1)
  return ((level.level - 1 + within) / PM25_LEVELS.length) * 100
}

// สีไล่ระดับต่อเนื่องสำหรับแผนที่: ใช้แกนเดียวกับแถบสีด้านบน (แต่ละระดับกว้าง 20%)
// สีจริงของแต่ละระดับอยู่ "กลางช่อง" ระหว่างช่องผสมสีกันแบบนุ่มนวล (oklab)
const RAMP = PM25_LEVELS.map((level, i) => ({ at: i * 20 + 10, color: level.color }))

/** สีของค่าฝุ่นบนแผนที่ (สตริงสี CSS) หรือ null ถ้าไม่มีข้อมูล */
export function pm25MapColor(value) {
  const t = pm25GaugePercent(value)
  if (t === null) return null
  if (t <= RAMP[0].at) return RAMP[0].color
  for (let i = 1; i < RAMP.length; i++) {
    if (t <= RAMP[i].at) {
      const share = ((t - RAMP[i - 1].at) / (RAMP[i].at - RAMP[i - 1].at)) * 100
      return `color-mix(in oklab, ${RAMP[i].color} ${share.toFixed(1)}%, ${RAMP[i - 1].color})`
    }
  }
  return RAMP.at(-1).color
}

/** แถบคำอธิบายสีของแผนที่ (CSS gradient) — ตรงกับ pm25MapColor ทุกจุด */
export const PM25_MAP_GRADIENT = `linear-gradient(90deg in oklab, ${RAMP.map((stop) => `${stop.color} ${stop.at}%`).join(', ')})`
