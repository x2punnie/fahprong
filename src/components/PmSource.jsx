import { RefreshCw } from 'lucide-react'
import { MAX_STATION_KM } from '../api/air4thai.js'

/**
 * ใต้ตัวเลขค่าฝุ่น: บอกว่าวัดจริงจากสถานีไหน/เป็นค่าประมาณ และเวลาที่อัปเดต
 * + แจ้งเตือนเมื่อดึงรอบล่าสุดไม่สำเร็จ (ยังแสดงค่าเดิมอยู่) พร้อมปุ่มลองใหม่
 * @param reading ผลของ pickPmReading / stationReading
 */
export default function PmSource({ reading, refreshFailed = false, onRetry }) {
  if (reading.kind === 'none') return null

  return (
    <>
      <p className="text-sm text-muted">{describe(reading)}</p>
      {refreshFailed && (
        <div role="status" className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <p className="text-sm font-semibold text-watch-ink">
            อัปเดตไม่สำเร็จ กำลังแสดงค่าเมื่อ {reading.time} น. ระบบจะลองใหม่เองทุก 15 นาที
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="flex min-h-11 items-center gap-1.5 rounded-full border border-watch-line bg-surface px-3.5 text-sm font-bold text-watch-ink hover:bg-surface-2"
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            ลองใหม่
          </button>
        </div>
      )}
    </>
  )
}

function describe(reading) {
  if (reading.kind === 'station') {
    const distance = reading.km < 1 ? 'ไม่ถึง 1' : Math.round(reading.km)
    return `วัดจริงที่${reading.station.name} ห่าง ${distance} กม. อัปเดต ${reading.time} น.`
  }
  const reason =
    reading.reason === 'offline' ? 'เชื่อมต่อสถานีวัดของกรมควบคุมมลพิษไม่ได้' : `ไม่มีสถานีวัดในระยะ ${MAX_STATION_KM} กม.`
  const time = reading.time ? ` อัปเดต ${reading.time} น.` : ''
  return `ค่าประมาณจากแบบจำลองพยากรณ์${time} (${reason})`
}
