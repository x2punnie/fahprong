import { formatOneDecimal } from '../logic/format.js'
import { PM25_LEVELS, PM25_UNIT, getPm25Level, pm25GaugePercent } from '../logic/pm25Level.js'

/** ตัวเลขค่าฝุ่น PM2.5 + ป้ายระดับสี (+ แถบสี 5 ระดับ ถ้า showBar — ตัวชี้เลื่อนไปหาค่าจริงตอนเปิดหน้า) */
export default function PM25Gauge({ value, showBar = true }) {
  const level = getPm25Level(value)

  if (!level) {
    return <p className="text-lg font-semibold text-muted">ยังไม่มีข้อมูลค่าฝุ่นสำหรับพื้นที่นี้</p>
  }

  const percent = pm25GaugePercent(value)

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <p className="text-4xl font-semibold tracking-tight text-ink tabular-nums">
          {formatOneDecimal(value)}
          <span className="ml-1.5 text-base font-medium tracking-normal text-muted">{PM25_UNIT}</span>
        </p>
        <p className="rounded-full px-3 py-0.5 text-base font-bold text-black" style={{ backgroundColor: level.color }}>
          ระดับ: {level.label}
        </p>
      </div>

      {showBar && (
        // overflow-clip: กล่องตัวชี้ที่ถูกเลื่อนไปทางขวาไม่ทำให้หน้าเลื่อนออกด้านข้าง (เผื่อขอบให้ตัวชี้ที่ปลายแถบ 8px)
        <div className="relative mt-5 overflow-clip [overflow-clip-margin:8px]" aria-hidden="true">
          <div className="flex h-3 gap-1">
            {PM25_LEVELS.map((item) => (
              <div key={item.level} className="flex-1 rounded-full" style={{ backgroundColor: item.color }} />
            ))}
          </div>
          {/* กล่องกว้างเท่าแถบสี เลื่อนไปตาม % เพื่อให้ตัวชี้ขยับด้วย transform (ลื่นกว่าเปลี่ยน left) */}
          <div
            className="gauge-marker pointer-events-none absolute inset-x-0 -top-1.5"
            style={{
              transform: `translateX(${percent}%)`,
            }}
          >
            <div className="h-6 w-1.5 -translate-x-1/2 rounded-full bg-ink ring-3 ring-page" />
          </div>
          <div className="mt-1.5 flex justify-between text-sm text-muted">
            <span>ดีมาก</span>
            <span>มีผลกระทบ</span>
          </div>
        </div>
      )}
    </div>
  )
}
