// วางจุดความร้อน (ละติจูด/ลองจิจูด) ลงบนแผนที่จังหวัด แล้วแยกว่าอยู่จังหวัดไหน ด้วยขอบเขตจังหวัดชุดเดียวกับที่วาดแผนที่
import SHAPES from '../data/thaiProvinceShapes.json'

// แผนที่ใน thaiProvinceShapes.json ใช้การแปลงพิกัดแบบเส้นตรง — ค่าคงที่ได้จากจุดกลางของ 77 จังหวัด
// shortcut: คลาดไม่ถึง 0.1 px (~0.2 กม.) จุดที่อยู่ชิดเส้นแบ่งจังหวัดมากๆ อาจถูกนับเป็นจังหวัดข้างเคียง; ถ้าต้องแม่นกว่านี้ ให้ใช้ขอบเขตจริงเป็นพิกัด
export function toMapPoint(lat, lon) {
  return { x: 65.3928 * lon - 6362.71, y: -67.1144 * lat + 1375.84 }
}

/** path "M x y L x y ... Z M ..." → วงขอบหลายวง (เกาะ) พร้อมกรอบสี่เหลี่ยมไว้ตัดเร็วๆ */
function parseProvince({ code, d }) {
  const rings = d
    .split('M')
    .filter((part) => part.trim())
    .map((part) =>
      part
        .replace(/Z/g, '')
        .split('L')
        .map((point) => point.trim().split(/\s+/).map(Number)),
    )
  const xs = rings.flat().map(([x]) => x)
  const ys = rings.flat().map(([, y]) => y)
  return { code, rings, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) }
}

let provinces = null

/** จุด (x, y) อยู่ในวงขอบไหม — นับเส้นที่ตัดผ่าน (คู่ = นอก, คี่ = ใน) */
function inside(rings, x, y) {
  let hit = false
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i]
      const [xj, yj] = ring[j]
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
    }
  }
  return hit
}

/** รหัสจังหวัดของจุดบนแผนที่ หรือ null ถ้าอยู่นอกประเทศไทย (เช่น ประเทศข้างเคียง กลางทะเล) */
export function provinceAt(x, y) {
  provinces ??= SHAPES.provinces.map(parseProvince)
  for (const p of provinces) {
    if (x >= p.minX && x <= p.maxX && y >= p.minY && y <= p.maxY && inside(p.rings, x, y)) return p.code
  }
  return null
}

/** จุดความร้อนจาก API → เฉพาะจุดในประเทศไทย พร้อมตำแหน่งบนแผนที่และรหัสจังหวัด */
export function placeHotspots(hotspots) {
  return hotspots.flatMap((spot) => {
    const { x, y } = toMapPoint(spot.lat, spot.lon)
    const code = provinceAt(x, y)
    return code ? [{ ...spot, x, y, code }] : []
  })
}

/** จุดของจังหวัดหนึ่ง → แยกตามรอบที่ดาวเทียมผ่าน (เวลาเดียวกัน) ใหม่สุดก่อน → [{ time, count }] */
export function groupByTime(spots) {
  const counts = new Map()
  for (const spot of spots) counts.set(spot.time, (counts.get(spot.time) ?? 0) + 1)
  return [...counts].map(([time, count]) => ({ time, count })).sort((a, b) => b.time.localeCompare(a.time))
}
