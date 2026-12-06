// ตัวช่วยเรื่องวันที่ — วันที่จาก Open-Meteo อยู่ในรูป 'YYYY-MM-DD' ตามเวลาประเทศไทย

const weekdayFormat = new Intl.DateTimeFormat('th-TH', { weekday: 'long' })
const shortDateFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short' })
const longDateFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'long' })
const isoDateInBangkok = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Bangkok',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const dateTimeInBangkok = new Intl.DateTimeFormat('th-TH', {
  timeZone: 'Asia/Bangkok',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

/** เวลาใดๆ (ISO) → '5 ธ.ค. 13:48 น.' ตามเวลาประเทศไทย */
export function shortDateTime(time) {
  return `${dateTimeInBangkok.format(new Date(time))} น.`
}

function toLocalDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** วันที่วันนี้ตามเวลาประเทศไทย เช่น '2026-12-05' */
export function todayInBangkok() {
  return isoDateInBangkok.format(new Date())
}

export function addDays(isoDate, days) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

/** 'วันพฤหัสบดี' */
export function weekdayName(isoDate) {
  return weekdayFormat.format(toLocalDate(isoDate))
}

/** '10 ธ.ค.' */
export function shortDate(isoDate) {
  return shortDateFormat.format(toLocalDate(isoDate))
}

/** '10 ธันวาคม' */
export function longDate(isoDate) {
  return longDateFormat.format(toLocalDate(isoDate))
}

/** index = ลำดับวันในพยากรณ์ (0 = วันนี้) → 'วันนี้' / 'พรุ่งนี้' / 'วันพฤหัสบดี' */
export function dayName(isoDate, index) {
  if (index === 0) return 'วันนี้'
  if (index === 1) return 'พรุ่งนี้'
  return weekdayName(isoDate)
}

/** 'พรุ่งนี้ (6 ธันวาคม)' หรือ 'วันพฤหัสบดีที่ 10 ธันวาคม' */
export function dayWithDate(isoDate, index) {
  if (index === 0 || index === 1) return `${dayName(isoDate, index)} (${longDate(isoDate)})`
  return `${weekdayName(isoDate)}ที่ ${longDate(isoDate)}`
}
