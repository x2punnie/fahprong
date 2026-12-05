import { CalendarCheck, CalendarX, MapPin, Recycle } from 'lucide-react'
import ChoiceGroup from '../components/ChoiceGroup.jsx'
import { CROPS, READINESS, findCrop, findReadiness } from '../data/crops.js'
import { buildHarvestAdvice } from '../logic/adviceText.js'
import { formatInt } from '../logic/format.js'
import { findHarvestWindow } from '../logic/harvestPlanner.js'

const CROP_OPTIONS = CROPS.map((crop) => ({ id: crop.id, label: crop.name, Icon: crop.Icon }))
const READINESS_OPTIONS = READINESS.map((item) => ({ id: item.id, label: item.label, hint: item.hint }))

/**
 * ผู้ช่วยวางแผนเก็บเกี่ยว — แนะนำช่วงวันเก็บเกี่ยวและตากผลผลิตจากพยากรณ์จริง
 * คอมจอกว้าง: ตัวเลือกทางซ้าย ผลการวางแผนทางขวา (เปลี่ยนตัวเลือกแล้วเห็นผลทันที)
 */
export default function HarvestPlannerPage({
  location,
  weather,
  cropId,
  onCropChange,
  readinessId,
  onReadinessChange,
  onOpenSearch,
  onNavigate,
}) {
  const crop = findCrop(cropId)
  const readiness = findReadiness(readinessId)
  const result = findHarvestWindow(weather.daily, {
    requiredDays: crop.requiredDays,
    startIndex: readiness.startIndex,
  })
  const advice = buildHarvestAdvice(result, crop)
  const ResultIcon = advice.found ? CalendarCheck : CalendarX

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight lg:text-3xl">ผู้ช่วยวางแผนเก็บเกี่ยว</h2>
        <p className="mt-1 text-base text-muted">เลือก 3 ข้อด้านล่าง แล้วดูวันที่แนะนำ</p>
      </div>

      <div className="space-y-5 xl:grid xl:grid-cols-2 xl:items-start xl:gap-8 xl:space-y-0">
        <div className="space-y-5">
          <section aria-labelledby="planner-area-title">
            <h3 id="planner-area-title" className="mb-2 text-lg font-bold">
              1. พื้นที่
            </h3>
            <div className="glass-card flex items-center gap-3 rounded-2xl py-2 pr-2 pl-3.5">
              <MapPin aria-hidden="true" className="size-6 shrink-0 text-accent" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg leading-snug font-bold">{location.name}</p>
                {location.detail && <p className="truncate text-sm leading-snug text-muted">{location.detail}</p>}
              </div>
              <button
                type="button"
                onClick={onOpenSearch}
                className="min-h-11 shrink-0 rounded-full border border-accent px-4 text-base font-bold text-accent-strong hover:bg-good-soft"
              >
                เปลี่ยน
              </button>
            </div>
          </section>

          <ChoiceGroup legend="2. ชนิดพืช" options={CROP_OPTIONS} value={crop.id} onChange={onCropChange} />

          <ChoiceGroup
            legend="3. ความพร้อมของผลผลิต"
            options={READINESS_OPTIONS}
            value={readiness.id}
            onChange={onReadinessChange}
            columns={1}
          />
        </div>

        {/* key = ผลลัพธ์: เปลี่ยนพืช/ความพร้อมแล้วผลใหม่ค่อยๆ ปรากฏ ให้รู้ว่าคำนวณใหม่แล้ว */}
        <section
          key={`${crop.id}-${readiness.id}-${advice.headline}`}
          aria-labelledby="planner-result-title"
          aria-live="polite"
          className={`glass-card page-enter rounded-[1.75rem] p-4 lg:p-6 ${
            advice.found ? 'border-good-line bg-good-soft' : 'border-watch-line bg-watch-soft'
          }`}
        >
          <h3 id="planner-result-title" className="flex items-center gap-2 text-lg font-bold text-ink">
            <ResultIcon
              aria-hidden="true"
              className={`size-6 shrink-0 ${advice.found ? 'text-good-line' : 'text-watch-line'}`}
            />
            ผลการวางแผน ({crop.name})
          </h3>
          <p
            className={`mt-2 text-xl leading-snug font-semibold lg:text-2xl lg:leading-snug ${
              advice.found ? 'text-good-ink' : 'text-watch-ink'
            }`}
          >
            {advice.headline}
          </p>

          {advice.schedule.length > 0 && (
            <ol className="mt-4 divide-y divide-line overflow-hidden rounded-2xl bg-surface">
              {advice.schedule.map((item) => (
                <li key={item.date} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <span>
                    <span className="block text-lg leading-snug font-bold text-ink">{item.label}</span>
                    <span className="block text-base text-good-ink">{item.task}</span>
                  </span>
                  <span className="shrink-0 text-base text-muted">ฝน {formatInt(item.rainChance)}%</span>
                </li>
              ))}
            </ol>
          )}

          <ul className="mt-4 space-y-1.5 text-lg text-ink">
            {advice.notes.map((note) => (
              <li key={note} className="flex gap-2.5">
                <span aria-hidden="true" className="mt-[0.75em] h-0.5 w-3.5 shrink-0 rounded-full bg-accent" />
                <span>{note}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => onNavigate('noburn')}
            className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-5 text-lg font-bold text-on-accent hover:bg-accent-strong"
          >
            <Recycle aria-hidden="true" className="size-5 shrink-0" />
            ดูวิธีจัดการเศษพืชโดยไม่เผา
          </button>
        </section>
      </div>
    </div>
  )
}
