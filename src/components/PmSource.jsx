import { MAX_STATION_KM } from '../api/air4thai.js'

/** บอกที่มาของค่าฝุ่นใต้ตัวเลข: วัดจริงจากสถานีไหน ห่างเท่าไร เมื่อไร — หรือเป็นค่าประมาณเพราะอะไร */
export default function PmSource({ live, stationsStatus }) {
  if (live) {
    const distance = live.km < 1 ? 'ไม่ถึง 1' : Math.round(live.km)
    return (
      <p className="text-sm text-muted">
        วัดจริงที่{live.station.name} ห่าง {distance} กม. อัปเดต {live.station.time} น.
      </p>
    )
  }
  const reason =
    stationsStatus === 'error'
      ? 'เชื่อมต่อสถานีวัดของกรมควบคุมมลพิษไม่ได้'
      : `ไม่มีสถานีวัดในระยะ ${MAX_STATION_KM} กม.`
  return (
    <p className="text-sm text-muted">
      ค่าประมาณจากแบบจำลองพยากรณ์ ({reason})
    </p>
  )
}
