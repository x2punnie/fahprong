import { ChevronDown, LoaderCircle, RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { MAX_STATION_KM, nearestStation } from '../api/air4thai.js'
import { AREAS } from '../data/thaiAreas.js'
import SHAPES from '../data/thaiProvinceShapes.json'
import { formatOneDecimal } from '../logic/format.js'
import { PM25_MAP_GRADIENT, PM25_UNIT, getPm25Level, pm25MapColor } from '../logic/pm25Level.js'
import { stationReading } from '../logic/pmReading.js'
import PmSource from './PmSource.jsx'

// ป้ายเกณฑ์ใต้แถบสี อยู่ที่รอยต่อระหว่างระดับ (ทุก 20%)
const LEGEND_TICKS = [
  { at: 20, label: '15' },
  { at: 40, label: '25' },
  { at: 60, label: '37.5' },
  { at: 80, label: '75' },
]

/**
 * แผนที่ค่าฝุ่น PM2.5 เฉลี่ย 24 ชม. รายจังหวัด วัดจริงจากสถานีที่ใกล้ใจกลางจังหวัดที่สุด
 * แตะจังหวัด หรือเลือกจากรายการ เพื่อดูค่า — จังหวัดที่ไม่มีสถานีในระยะเป็นสีเทา
 * @param stations ผลจาก useAirStations (ดึงครั้งเดียวทั้งแอป อัปเดตเองทุก 10 นาที)
 */
export default function ThaiPmMap({ highlightCode, stations }) {
  const [selectedCode, setSelectedCode] = useState(highlightCode ?? AREAS[0].code)

  const ready = stations.status === 'ready'
  const nearestByProvince = useMemo(
    () => new Map(AREAS.map((province) => [province.code, nearestStation(stations.stations, province.lat, province.lon)])),
    [stations.stations],
  )
  const shown = nearestByProvince.get(selectedCode) ?? null
  const shownValue = shown?.station.pm25 ?? null
  const shownLevel = getPm25Level(shownValue)
  const selectedShape = SHAPES.provinces.find((shape) => shape.code === selectedCode)
  const homeShape = SHAPES.provinces.find((shape) => shape.code === highlightCode)

  return (
    <section aria-labelledby="pm-map-title" className="glass-card rounded-[1.75rem] p-4 lg:p-5">
      <h3 id="pm-map-title" className="text-lg font-bold text-ink">
        แผนที่ค่าฝุ่น PM2.5 รายจังหวัด
      </h3>
      <p className="text-base text-muted">เฉลี่ย 24 ชม. แตะจังหวัดบนแผนที่เพื่อดูค่า</p>

      {/* จังหวัดที่กำลังดู — เลือกจากรายการได้ด้วย (ใช้แทนแผนที่สำหรับคีย์บอร์ดและโปรแกรมอ่านหน้าจอ) */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="relative">
          <label htmlFor="map-province" className="sr-only">
            เลือกจังหวัดเพื่อดูค่าฝุ่น
          </label>
          <select
            id="map-province"
            value={selectedCode}
            onChange={(event) => setSelectedCode(event.target.value)}
            className="min-h-11 cursor-pointer appearance-none rounded-full border border-line-strong bg-surface py-1.5 pr-9 pl-4 text-lg font-bold text-ink"
          >
            {AREAS.map((province) => (
              <option key={province.code} value={province.code}>
                {province.name}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-muted"
          />
        </div>
        <div aria-live="polite">
          <MapStatus status={stations.status} value={shownValue} level={shownLevel} onRetry={stations.retry} />
        </div>
      </div>
      {ready && shown && (
        <div className="mt-1.5">
          <PmSource reading={stationReading(shown)} />
        </div>
      )}

      <div className="relative mx-auto mt-3 max-w-[23rem]">
        <svg
          viewBox={`0 0 ${SHAPES.width} ${SHAPES.height}`}
          className="block h-auto w-full touch-manipulation"
          role="img"
          aria-label="แผนที่ประเทศไทย ระบายสีตามค่าฝุ่น PM2.5 ของแต่ละจังหวัด"
        >
          {SHAPES.provinces.map((shape) => {
            const color = ready ? pm25MapColor(nearestByProvince.get(shape.code)?.station.pm25 ?? null) : null
            return (
              <path
                key={shape.code}
                d={shape.d}
                className="province-fill cursor-pointer hover:brightness-110"
                style={{
                  fill: color ?? 'var(--surface-2)',
                  // ลงสีไล่จากเหนือลงใต้
                  '--fill-delay': `${Math.round(shape.cy * 0.7)}ms`,
                }}
                stroke="var(--page)"
                strokeWidth={0.9}
                strokeLinejoin="round"
                onClick={() => setSelectedCode(shape.code)}
              />
            )
          })}
          {/* เส้นขอบจังหวัดที่เลือก วาดทับด้านบนสุดให้เห็นชัด */}
          {selectedShape && (
            <path
              d={selectedShape.d}
              fill="none"
              stroke="var(--ink)"
              strokeWidth={2.6}
              strokeLinejoin="round"
              pointerEvents="none"
            />
          )}
          {/* จุดบอกจังหวัดของผู้ใช้ */}
          {homeShape && (
            <g pointerEvents="none">
              <circle cx={homeShape.cx} cy={homeShape.cy} r={9} fill="var(--ink)" opacity={0.18} />
              <circle cx={homeShape.cx} cy={homeShape.cy} r={4.5} fill="var(--ink)" stroke="var(--page)" strokeWidth={2} />
            </g>
          )}
        </svg>
        {homeShape && (
          <p className="absolute top-1 right-0 flex items-center gap-1.5 text-sm text-muted">
            <span aria-hidden="true" className="size-2.5 rounded-full bg-ink ring-2 ring-page" />
            จังหวัดของคุณ
          </p>
        )}
      </div>

      <div className="mt-3" aria-hidden="true">
        <div className="h-3 rounded-full" style={{ backgroundImage: PM25_MAP_GRADIENT }} />
        <div className="relative mt-1 h-5 text-sm text-muted tabular-nums">
          {LEGEND_TICKS.map((tick) => (
            <span key={tick.at} className="absolute -translate-x-1/2" style={{ left: `${tick.at}%` }}>
              {tick.label}
            </span>
          ))}
        </div>
        <div className="flex justify-between text-sm text-muted">
          <span>ดีมาก</span>
          <span>มีผลกระทบ</span>
        </div>
      </div>
      <p className="mt-2 flex items-center gap-2 text-sm text-muted">
        <span aria-hidden="true" className="size-3.5 shrink-0 rounded-sm border border-line bg-surface-2" />
        สีเทา = ไม่มีสถานีวัดในระยะ {MAX_STATION_KM} กม. จากใจกลางจังหวัด
      </p>
      <p className="mt-1 text-sm text-muted">
        ค่าเฉลี่ย 24 ชม. ({PM25_UNIT}) วัดจริงจากสถานีของกรมควบคุมมลพิษที่ใกล้ใจกลางจังหวัดที่สุด
      </p>
    </section>
  )
}

function MapStatus({ status, value, level, onRetry }) {
  if (status === 'loading') {
    return (
      <span className="flex items-center gap-2 text-base text-muted">
        <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-accent" />
        กำลังโหลดค่าฝุ่น...
      </span>
    )
  }
  if (status === 'error') {
    return (
      <span className="flex flex-wrap items-center gap-2 text-base text-bad-ink">
        โหลดค่าฝุ่นรายจังหวัดไม่ได้
        <button
          type="button"
          onClick={onRetry}
          className="flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 font-bold text-ink hover:bg-surface-2"
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          ลองใหม่
        </button>
      </span>
    )
  }
  if (!level) return <span className="text-base text-muted">ไม่มีสถานีวัดใกล้จังหวัดนี้</span>
  return (
    <span className="flex items-center gap-2">
      <span className="text-2xl font-semibold tracking-tight text-ink tabular-nums">{formatOneDecimal(value)}</span>
      <span className="rounded-full px-2.5 py-0.5 text-sm font-bold text-black" style={{ backgroundColor: level.color }}>
        {level.label}
      </span>
    </span>
  )
}
