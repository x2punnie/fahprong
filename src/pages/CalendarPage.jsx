import { Thermometer, Umbrella, Wind } from 'lucide-react'
import { dayName, shortDate } from '../logic/dates.js'
import { DAY_STATUS, getDayStatus } from '../logic/dayStatus.js'
import { formatInt, formatOneDecimal } from '../logic/format.js'
import { getPm25Level } from '../logic/pm25Level.js'
import { describeWeather } from '../logic/weatherCode.js'

const DAYS_PER_GROUP = 7

/**
 * ปฏิทินอากาศ 14 วัน แยกสีสถานะแต่ละวัน แบ่งเป็น 7 วันแรก / 7 วันถัดไป
 * มือถือ: การ์ดวันละใบเรียงลงมา / แท็บเล็ต: การ์ด 2 คอลัมน์ / คอมจอกว้าง (1280px ขึ้นไป): ตารางแถวละ 1 วัน
 */
export default function CalendarPage({ weather, air }) {
  const pmByDate = new Map(air.daily.map((day) => [day.date, day.pm25]))
  const days = weather.daily.map((day, index) => toDayInfo(day, index, pmByDate.get(day.date) ?? null))
  const groups = []
  for (let start = 0; start < days.length; start += DAYS_PER_GROUP) {
    groups.push(days.slice(start, start + DAYS_PER_GROUP))
  }

  return (
    <div className="space-y-6">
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

      {groups.map((group, groupIndex) => {
        const first = group[0].day
        const last = group[group.length - 1].day
        const titleId = `calendar-group-${groupIndex}`
        return (
          <section key={first.date} aria-labelledby={titleId}>
            <h3 id={titleId} className="mb-2.5 text-lg font-bold">
              {groupIndex === 0 ? `${group.length} วันแรก` : `${group.length} วันถัดไป`}{' '}
              <span className="font-normal text-muted">
                ({shortDate(first.date)} – {shortDate(last.date)})
              </span>
            </h3>
            <ol className="grid gap-3 md:grid-cols-2 xl:hidden">
              {group.map((info) => (
                <DayCard key={info.day.date} info={info} />
              ))}
            </ol>
            <DayTable days={group} labelledBy={titleId} />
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

function toDayInfo(day, index, pm25) {
  return {
    day,
    index,
    pm25,
    status: DAY_STATUS[getDayStatus(day)],
    sky: describeWeather(day.weatherCode),
    pmLevel: getPm25Level(pm25),
  }
}

/** มือถือ/แท็บเล็ต: แถบสีด้านซ้าย ชื่อวัน + ป้ายสถานะบรรทัดแรก รายละเอียด 2 คอลัมน์ตรงแนวกันด้านล่าง */
function DayCard({ info }) {
  const { day, index, status, sky } = info

  return (
    <li className="glass-card flex overflow-hidden rounded-2xl">
      <div aria-hidden="true" className={`w-1.5 shrink-0 ${status.badgeClass}`} />

      <div className="min-w-0 flex-1 px-3.5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="text-lg leading-snug font-bold text-ink">
            {dayName(day.date, index)} <span className="text-base font-normal text-muted">{shortDate(day.date)}</span>
          </p>
          <StatusChip status={status} className="text-sm" />
        </div>

        {/* 2 คอลัมน์ ตรงแนวเดียวกันทุกการ์ด: ซ้าย (ท้องฟ้า, อุณหภูมิ) ข้อความสั้น กว้างคงที่ / ขวา (ฝน, ฝุ่น) ข้อความยาว ได้ที่เหลือ */}
        <ul className="mt-2 grid grid-cols-[7.75rem_minmax(0,1fr)] gap-x-2 gap-y-1.5 text-base text-ink">
          <Fact Icon={sky.Icon}>{sky.text}</Fact>
          <Fact Icon={Umbrella}>
            โอกาสฝน {formatInt(day.rainChance)}%{' '}
            <span className="whitespace-nowrap text-muted">({formatOneDecimal(day.rainSum)} มม.)</span>
          </Fact>
          <Fact Icon={Thermometer}>
            {formatInt(day.tempMax)}° / {formatInt(day.tempMin)}°
          </Fact>
          {/* ฝุ่นระดับ "เริ่มมีผลกระทบฯ" ขึ้นไป ป้ายยาวเกินช่องขวาบนจอมือถือ → ขึ้นบรรทัดของตัวเองเต็มความกว้าง */}
          <Fact Icon={Wind} className={info.pmLevel?.level >= 4 ? 'col-span-2' : ''}>
            <PmValue info={info} prefix="ฝุ่น " />
          </Fact>
        </ul>
      </div>
    </li>
  )
}

function Fact({ Icon, className = '', children }) {
  return (
    <li className={`flex items-start gap-1.5 ${className}`}>
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

/** คอมจอกว้าง: ตารางแถวละ 1 วัน หัวคอลัมน์บอกครั้งเดียว ข้อมูลตรงแนวกันทุกแถว (ความกว้างคอลัมน์เท่ากันทั้ง 2 ตาราง) */
function DayTable({ days, labelledBy }) {
  const headClass = 'px-3 py-2.5 font-semibold'

  return (
    <div className="glass-card hidden overflow-hidden rounded-2xl xl:block">
      <table aria-labelledby={labelledBy} className="w-full table-fixed text-left text-lg text-ink">
        <thead className="border-b border-line text-base text-muted">
          <tr>
            <th scope="col" className={`w-[18%] pl-5 ${headClass}`}>
              วัน
            </th>
            <th scope="col" className={`w-[15%] ${headClass}`}>
              ท้องฟ้า
            </th>
            <th scope="col" className={`w-[10%] ${headClass}`}>
              สูง / ต่ำ
            </th>
            <th scope="col" className={`w-[15%] ${headClass}`}>
              โอกาสฝน
            </th>
            <th scope="col" className={`w-[24%] ${headClass}`}>
              ฝุ่น
            </th>
            <th scope="col" className={`w-[18%] ${headClass}`}>
              สถานะ
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {days.map((info) => (
            <DayRow key={info.day.date} info={info} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DayRow({ info }) {
  const { day, index, status, sky } = info
  const SkyIcon = sky.Icon

  return (
    <tr>
      {/* แถบสีสถานะด้านซ้าย (6px + ระยะใน 14px = ตรงกับหัวคอลัมน์ที่เว้น 20px) */}
      <th scope="row" className={`border-l-6 py-3 pr-3 pl-3.5 font-normal ${status.borderClass}`}>
        <span className="font-bold">{dayName(day.date, index)}</span>{' '}
        <span className="text-base text-muted">{shortDate(day.date)}</span>
      </th>
      <td className="px-3 py-3">
        <span className="flex items-center gap-2">
          <SkyIcon aria-hidden="true" className="size-5 shrink-0 text-muted" />
          {sky.text}
        </span>
      </td>
      <td className="px-3 py-3">
        <span className="font-semibold">{formatInt(day.tempMax)}°</span>{' '}
        <span className="text-muted">/ {formatInt(day.tempMin)}°</span>
      </td>
      <td className="px-3 py-3">
        {formatInt(day.rainChance)}%{' '}
        <span className="text-base whitespace-nowrap text-muted">({formatOneDecimal(day.rainSum)} มม.)</span>
      </td>
      <td className="px-3 py-3">
        <PmValue info={info} />
      </td>
      <td className="px-3 py-3">
        <StatusChip status={status} className="text-base" />
      </td>
    </tr>
  )
}

function StatusChip({ status, className }) {
  const StatusIcon = status.Icon
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${status.badgeClass} ${className}`}
    >
      <StatusIcon aria-hidden="true" className="size-4 shrink-0" />
      {status.shortLabel}
    </span>
  )
}

function PmValue({ info, prefix = '' }) {
  const { pm25, pmLevel } = info
  if (!pmLevel) return <span className="text-muted">ไม่มีข้อมูลฝุ่น</span>
  return (
    <>
      {prefix}
      {formatOneDecimal(pm25)}{' '}
      <span
        className="inline-block rounded px-1.5 text-sm font-semibold text-black"
        style={{ backgroundColor: pmLevel.color }}
      >
        {pmLevel.label}
      </span>
    </>
  )
}
