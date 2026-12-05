import { Thermometer, Umbrella, Wind } from 'lucide-react'
import { dayName, shortDate } from '../logic/dates.js'
import { DAY_STATUS, getDayStatus } from '../logic/dayStatus.js'
import { formatInt, formatOneDecimal } from '../logic/format.js'
import { getPm25Level } from '../logic/pm25Level.js'
import { describeWeather } from '../logic/weatherCode.js'

const DAYS_PER_ROW = 7

/**
 * ปฏิทินอากาศ 14 วัน แยกสีสถานะแต่ละวัน
 * มือถือ: รายการเรียงลงมา / แท็บเล็ต: 2 คอลัมน์ / คอมจอกว้าง (1280px ขึ้นไป): แถวละ 7 วัน (7 วันแรก + 7 วันถัดไป)
 */
export default function CalendarPage({ weather, air }) {
  const pmByDate = new Map(air.daily.map((day) => [day.date, day.pm25]))
  const days = weather.daily.map((day, index) => ({ day, index }))
  const rows = []
  for (let start = 0; start < days.length; start += DAYS_PER_ROW) {
    rows.push(days.slice(start, start + DAYS_PER_ROW))
  }

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-semibold tracking-tight lg:text-3xl">ปฏิทินอากาศ {weather.daily.length} วัน</h2>

      <ul
        aria-label="ความหมายของสี"
        className="glass-card flex flex-wrap gap-x-5 gap-y-2 rounded-2xl px-3.5 py-3 text-base"
      >
        {Object.values(DAY_STATUS).map((status) => {
          const StatusIcon = status.Icon
          return (
            <li key={status.key} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`flex size-6 shrink-0 items-center justify-center rounded-full ${status.badgeClass}`}
              >
                <StatusIcon className="size-4" />
              </span>
              <span>{status.label}</span>
            </li>
          )
        })}
      </ul>

      {rows.map((row, rowIndex) => {
        const first = row[0]
        const last = row[row.length - 1]
        const titleId = `calendar-row-${rowIndex}`
        return (
          <section key={first.day.date} aria-labelledby={titleId}>
            <h3 id={titleId} className="mb-2 text-lg font-bold">
              {rowIndex === 0 ? `${row.length} วันแรก` : `${row.length} วันถัดไป`}{' '}
              <span className="font-normal text-muted">
                ({shortDate(first.day.date)} – {shortDate(last.day.date)})
              </span>
            </h3>
            <ol className="grid gap-2 md:grid-cols-2 xl:grid-cols-7">
              {row.map(({ day, index }) => (
                <DayCard key={day.date} day={day} index={index} pm25={pmByDate.get(day.date) ?? null} />
              ))}
            </ol>
          </section>
        )
      })}

      <div className="space-y-0.5 text-sm text-muted">
        <p>ค่าฝุ่นพยากรณ์ล่วงหน้าได้เพียงไม่กี่วัน วันที่ยังไม่มีพยากรณ์จะแสดงว่า &quot;ไม่มีข้อมูลฝุ่น&quot;</p>
        <p>ค่าฝุ่นเป็นค่าประมาณจากแบบจำลองพยากรณ์</p>
      </div>
    </div>
  )
}

/**
 * 1 วัน
 * มือถือ/แท็บเล็ต: แถวกะทัดรัด — แถบสีด้านซ้าย ชื่อวัน + ป้ายสถานะบรรทัดแรก รายละเอียดเรียงต่อกันบรรทัดถัดไป
 * คอมจอกว้าง (xl): การ์ดแนวตั้ง แถบสีด้านบนพร้อมชื่อสถานะ เหมือนแปลงนาที่มีป้ายปักบอก
 */
function DayCard({ day, index, pm25 }) {
  const status = DAY_STATUS[getDayStatus(day)]
  const StatusIcon = status.Icon
  const sky = describeWeather(day.weatherCode)
  const SkyIcon = sky.Icon
  const pmLevel = getPm25Level(pm25)

  return (
    <li className="glass-card flex overflow-hidden rounded-2xl xl:flex-col">
      <div
        className={`w-1.5 shrink-0 xl:flex xl:min-h-14 xl:w-auto xl:items-start xl:gap-1.5 xl:px-2.5 xl:py-2 xl:text-sm xl:leading-snug xl:font-bold ${status.badgeClass}`}
      >
        <StatusIcon aria-hidden="true" className="hidden size-4 shrink-0 xl:mt-0.5 xl:block" />
        <span className="sr-only xl:not-sr-only">{status.shortLabel}</span>
      </div>

      <div className="min-w-0 flex-1 px-3.5 py-2.5 xl:p-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="text-lg leading-snug font-bold text-ink xl:text-base">
            {dayName(day.date, index)}{' '}
            <span className="text-base font-normal text-muted xl:block">{shortDate(day.date)}</span>
          </p>
          <span
            aria-hidden="true"
            className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-bold xl:hidden ${status.badgeClass}`}
          >
            <StatusIcon className="size-4 shrink-0" />
            {status.shortLabel}
          </span>
        </div>

        <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-base text-ink xl:mt-1.5 xl:flex-col xl:gap-y-1 xl:text-sm">
          <Fact Icon={SkyIcon}>{sky.text}</Fact>
          <Fact Icon={Thermometer}>
            {formatInt(day.tempMax)}° / {formatInt(day.tempMin)}°
          </Fact>
          <Fact Icon={Umbrella}>
            โอกาสฝน {formatInt(day.rainChance)}% <span className="text-muted">({formatOneDecimal(day.rainSum)} มม.)</span>
          </Fact>
          <Fact Icon={Wind}>
            {pmLevel ? (
              <>
                ฝุ่น {formatOneDecimal(pm25)}{' '}
                <span
                  className="inline-block rounded px-1.5 text-sm font-semibold text-black xl:leading-snug"
                  style={{ backgroundColor: pmLevel.color }}
                >
                  {pmLevel.label}
                </span>
              </>
            ) : (
              <span className="text-muted">ไม่มีข้อมูลฝุ่น</span>
            )}
          </Fact>
        </ul>
      </div>
    </li>
  )
}

function Fact({ Icon, children }) {
  return (
    <li className="flex items-start gap-1.5">
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted xl:size-4" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}
