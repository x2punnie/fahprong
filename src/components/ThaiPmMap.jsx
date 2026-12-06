import { ChevronDown, Flame, LoaderCircle, RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { MAX_STATION_KM, nearestStation } from '../api/air4thai.js'
import { fetchHotspots } from '../api/hotspots.js'
import { AREAS } from '../data/thaiAreas.js'
import SHAPES from '../data/thaiProvinceShapes.json'
import { useBackendData } from '../hooks/useBackendData.js'
import { shortDateTime } from '../logic/dates.js'
import { formatOneDecimal } from '../logic/format.js'
import { groupByTime, placeHotspots } from '../logic/hotspotMap.js'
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

  // จุดความร้อนจากดาวเทียม — ข้อมูลประกอบ แยกจากค่าฝุ่น (โหลดไม่ได้ก็ไม่กระทบแผนที่ค่าฝุ่น)
  const hotspots = useBackendData(fetchHotspots)
  const [showHotspots, setShowHotspots] = useState(true)
  const placedHotspots = useMemo(() => (hotspots.data ? placeHotspots(hotspots.data.hotspots) : []), [hotspots.data])
  const selectedHotspots = placedHotspots.filter((spot) => spot.code === selectedCode)
  const selectedName = AREAS.find((province) => province.code === selectedCode)?.name ?? ''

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
          {showHotspots &&
            placedHotspots.map((spot, i) => (
              <circle
                key={`${spot.time}-${i}`}
                cx={spot.x}
                cy={spot.y}
                r={3}
                fill="#b91c1c"
                stroke="#ffffff"
                strokeWidth={1}
                pointerEvents="none"
              />
            ))}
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

      <HotspotInfo
        hotspots={hotspots}
        spots={selectedHotspots}
        provinceName={selectedName}
        show={showHotspots}
        onToggle={() => setShowHotspots((value) => !value)}
      />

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

/**
 * จุดความร้อนของจังหวัดที่เลือก — จำนวน เวลาที่ดาวเทียมตรวจพบ ที่มา และข้อควรรู้
 * โหลดไม่ได้ = บอกว่าไม่มีข้อมูล (ไม่ใช่ "ไม่มีไฟ")
 */
function HotspotInfo({ hotspots, spots, provinceName, show, onToggle }) {
  const ready = hotspots.status === 'ready'

  return (
    <section aria-labelledby="hotspot-title" className="mt-3 rounded-2xl bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 id="hotspot-title" className="flex items-center gap-1.5 text-base font-bold text-ink">
          <Flame aria-hidden="true" className="size-5 shrink-0 text-bad-line" />
          จุดความร้อนใน{provinceName} (24 ชม.ล่าสุด)
        </h4>
        {ready && (
          <button
            type="button"
            onClick={onToggle}
            className="min-h-11 rounded-full border border-line-strong bg-surface px-3.5 text-sm font-bold text-ink hover:bg-surface-2"
          >
            {show ? 'ซ่อนจุดบนแผนที่' : 'แสดงจุดบนแผนที่'}
          </button>
        )}
      </div>

      <div aria-live="polite" className="mt-1.5 text-base text-ink">
        <HotspotStatus hotspots={hotspots} spots={spots} />
      </div>

      {ready && (
        <p className="mt-2 flex items-start gap-2 text-sm text-muted">
          <span aria-hidden="true" className="mt-1 size-3 shrink-0 rounded-full border border-white bg-[#b91c1c]" />
          <span>
            จุดสีแดงบนแผนที่ = ตำแหน่งที่ตรวจพบ · ที่มา: NASA FIRMS ดาวเทียม VIIRS ({hotspots.data.satellites.join(', ')})
            ข้อมูลอัปเดต {shortDateTime(hotspots.data.updatedAt)}
          </span>
        </p>
      )}
      <p className="mt-1 text-sm text-muted">
        จุดความร้อน คือตำแหน่งที่ดาวเทียมตรวจพบความร้อนสูงผิดปกติ อาจเป็นไฟป่า การเผาในที่โล่ง หรือแหล่งความร้อนอื่น
        ใช้ดูประกอบเท่านั้น ไม่ได้บอกว่าใครเผา และไม่ได้บอกว่าเป็นต้นเหตุของค่าฝุ่นในจังหวัดนี้
      </p>
    </section>
  )
}

function HotspotStatus({ hotspots, spots }) {
  if (hotspots.status === 'loading') {
    return (
      <span className="flex items-center gap-2 text-muted">
        <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-accent" />
        กำลังโหลดจุดความร้อน...
      </span>
    )
  }
  if (hotspots.status === 'error') {
    return (
      <span className="flex flex-wrap items-center gap-2 text-bad-ink">
        โหลดข้อมูลจุดความร้อนไม่ได้ ตอนนี้จึงบอกไม่ได้ว่ามีจุดความร้อนหรือไม่
        <button
          type="button"
          onClick={hotspots.retry}
          className="flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 font-bold text-ink hover:bg-surface-2"
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          ลองใหม่
        </button>
      </span>
    )
  }
  if (!spots.length) {
    return <span>ดาวเทียมไม่พบจุดความร้อนในจังหวัดนี้ (ถ้ามีเมฆมากหรือไฟมีขนาดเล็ก ดาวเทียมอาจตรวจไม่พบ)</span>
  }
  return (
    <>
      <p className="font-bold">ดาวเทียมตรวจพบ {spots.length} จุด</p>
      <ul className="mt-0.5 text-base text-ink tabular-nums">
        {groupByTime(spots).map(({ time, count }) => (
          <li key={time}>
            {shortDateTime(time)} · {count} จุด
          </li>
        ))}
      </ul>
    </>
  )
}
