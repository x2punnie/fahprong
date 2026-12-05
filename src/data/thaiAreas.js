// จังหวัด 77 จังหวัด → อำเภอ/เขต 928 แห่ง พร้อมพิกัดกลาง (ใช้ขอพยากรณ์อากาศ)
// ที่มา: ขอบเขตการปกครอง กรมการปกครอง ผ่าน OpenGISData-Thailand (CC BY 4.0)
// แปลงจากไฟล์ต้นฉบับครั้งเดียวด้วยสคริปต์ ไม่ได้พิมพ์เอง
import AREAS from './thaiAreas.json'

export { AREAS }

const BANGKOK_CODE = '10'

export const provinceLabel = (province) =>
  province.code === BANGKOK_CODE ? province.name : `จังหวัด${province.name}`

export const districtLabel = (province, districtName) =>
  `${province.code === BANGKOK_CODE ? 'เขต' : 'อำเภอ'}${districtName}`

/** จังหวัดของพิกัด GPS — ดูจากใจกลางอำเภอที่ใกล้ที่สุด (แม่นกว่าดูจากใจกลางจังหวัด) */
export function provinceCodeNear(latitude, longitude) {
  let best = null
  let bestDistance = Infinity
  for (const province of AREAS) {
    for (const district of province.districts) {
      const distance = (district.lat - latitude) ** 2 + ((district.lon - longitude) * 0.97) ** 2
      if (distance < bestDistance) {
        bestDistance = distance
        best = province.code
      }
    }
  }
  return best
}
