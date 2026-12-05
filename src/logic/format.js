const isNumber = (value) => typeof value === 'number' && !Number.isNaN(value)

/** ปัดเป็นจำนวนเต็ม ถ้าไม่มีข้อมูลแสดง '–' */
export function formatInt(value) {
  return isNumber(value) ? String(Math.round(value)) : '–'
}

/** ทศนิยม 1 ตำแหน่ง (ตัด .0 ทิ้ง) ถ้าไม่มีข้อมูลแสดง '–' */
export function formatOneDecimal(value) {
  return isNumber(value) ? String(Math.round(value * 10) / 10) : '–'
}
