import { Droplets, Thermometer, Umbrella, Wind } from 'lucide-react'
import { MAX_STATION_KM } from '../api/air4thai.js'
import PM25Gauge from '../components/PM25Gauge.jsx'
import PmSource from '../components/PmSource.jsx'
import SkyScene from '../components/SkyScene.jsx'
import WeatherStat from '../components/WeatherStat.jsx'
import { buildHomeAdvice } from '../logic/adviceText.js'
import { shortDate } from '../logic/dates.js'
import { DAY_STATUS } from '../logic/dayStatus.js'
import { formatInt, formatOneDecimal } from '../logic/format.js'
import { getPm25Level } from '../logic/pm25Level.js'
import { describeWeather } from '../logic/weatherCode.js'
import { compassName } from '../logic/windReading.js'

/**
 * หน้าหลัก — วันนี้ควรทำอะไรดี?
 * ทั้งหน้าคือฉากท้องฟ้าของวันนี้: คำแนะนำตัวใหญ่ทางซ้าย การ์ดกระจกสภาพอากาศทางขวา (มือถือเรียงลงมา)
 */
/**
 * @param pm { reading (ผลของ pickPmReading), refreshFailed, onRetry }
 * @param wind ผลของ pickWindReading
 */
export default function HomePage({ weather, pm, wind }) {
  const today = weather.daily[0]
  const pmValue = pm.reading.pm25
  const pmLevel = getPm25Level(pmValue)
  const advice = buildHomeAdvice(weather.daily, pmLevel)
  const skyCode = weather.current.weatherCode ?? today.weatherCode
  const sky = describeWeather(skyCode)
  const status = DAY_STATUS[advice.tone]
  const StatusIcon = status.Icon

  return (
    <SkyScene weatherCode={skyCode} pmLevel={pmLevel?.level} className="rounded-[1.75rem] border border-line">
      <div className="grid gap-5 px-4 pt-5 pb-4 sm:px-7 sm:pt-7 sm:pb-6 lg:px-10 lg:pt-12 lg:pb-10 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:items-end xl:gap-10">
        {/* จำกัดความกว้างบนจอกลาง ให้ตัวหนังสือไม่วิ่งไปทับแสงดวงอาทิตย์มุมขวา */}
        <div className="sky-text lg:max-w-[32rem] xl:max-w-none">
          <div className="rise flex flex-wrap items-center gap-2.5" style={{ '--rise-delay': '0ms' }}>
            <span className="text-base font-semibold text-ink/80">วันนี้ควรทำอะไรดี?</span>
            <span
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-bold ${status.badgeClass}`}
            >
              <StatusIcon aria-hidden="true" className="size-4 shrink-0" />
              {status.shortLabel}
            </span>
          </div>

          <h2
            className="rise mt-3 text-2xl leading-[1.35] font-medium tracking-tight text-ink sm:text-3xl sm:leading-[1.3] xl:text-4xl xl:leading-[1.28]"
            style={{ '--rise-delay': '90ms' }}
          >
            {advice.headline}
          </h2>

          <ul className="rise mt-4 space-y-2 text-lg text-ink" style={{ '--rise-delay': '180ms' }}>
            {advice.lines.map((line) => (
              <li key={line} className="flex gap-2.5">
                <span aria-hidden="true" className="mt-[0.75em] h-0.5 w-3.5 shrink-0 rounded-full bg-accent" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <section
          aria-labelledby="today-weather-title"
          className="glass rise w-full max-w-xl rounded-[1.5rem] p-3 sm:p-4 xl:max-w-none"
          style={{ '--rise-delay': '260ms' }}
        >
          <div className="flex items-baseline justify-between gap-3 px-1">
            <h3 id="today-weather-title" className="text-lg font-bold text-ink">
              สภาพอากาศวันนี้
            </h3>
            <span className="text-base text-muted">{shortDate(today.date)}</span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <WeatherStat
              icon={Thermometer}
              label="อุณหภูมิ"
              value={formatInt(weather.current.temperature)}
              unit="°C"
              sub={
                // ตัดบรรทัดได้เฉพาะระหว่าง "สูงสุด" กับ "ต่ำสุด" ไม่ให้ตัวเลขหลุดไปอยู่บรรทัดใหม่คนเดียว
                <>
                  <span className="whitespace-nowrap">สูงสุด {formatInt(today.tempMax)}°</span>{' '}
                  <span className="whitespace-nowrap">ต่ำสุด {formatInt(today.tempMin)}°</span>
                </>
              }
            />
            <WeatherStat
              icon={Umbrella}
              label="โอกาสฝนตก"
              value={formatInt(today.rainChance)}
              unit="%"
              sub={`ปริมาณฝน ${formatOneDecimal(today.rainSum)} มม.`}
            />
            <WeatherStat icon={Droplets} label="ความชื้น" value={formatInt(weather.current.humidity)} unit="%" />
            <WeatherStat icon={sky.Icon} label="ท้องฟ้า" value={<span className="text-xl">{sky.text}</span>} />
            <div className="col-span-2">
              <WeatherStat icon={Wind} label="ลม" {...windStat(wind)} />
            </div>
          </div>

          <div className="mt-2 rounded-2xl bg-surface p-3">
            <p className="flex items-center gap-1.5 text-base font-semibold text-muted">
              <Wind aria-hidden="true" className="size-5 shrink-0 text-accent" />
              ค่าฝุ่น PM2.5 (เฉลี่ย 24 ชม.)
            </p>
            <div className="mt-1">
              <PM25Gauge value={pmValue} showBar={false} />
            </div>
            <div className="mt-1.5">
              <PmSource reading={pm.reading} refreshFailed={pm.refreshFailed} onRetry={pm.onRetry} />
            </div>
          </div>
        </section>
      </div>
    </SkyScene>
  )
}

/** ช่องลม: ความเร็ว + ทิศที่ลมพัดมา + บอกว่าวัดจริงที่สถานีไหน หรือเป็นค่าจากแบบจำลอง พร้อมเวลา */
function windStat(wind) {
  const text = (value) => <span className="text-xl">{value}</span>
  if (wind.kind === 'loading') return { value: text('กำลังโหลด...') }
  if (wind.kind === 'none') return { value: text('ไม่มีข้อมูล'), sub: 'โหลดข้อมูลลมไม่ได้' }

  const calm = wind.speed < 1
  const direction = !calm && wind.direction != null ? `พัดมาจากทิศ${compassName(wind.direction)} · ` : ''
  let source
  if (wind.kind === 'station') {
    const distance = wind.km < 1 ? 'ไม่ถึง 1' : Math.round(wind.km)
    source = `วัดจริงที่สถานี${wind.station.name} (กรมอุตุนิยมวิทยา) ห่าง ${distance} กม. เวลา ${wind.time} น.`
  } else {
    const reason =
      wind.reason === 'offline' ? 'เชื่อมต่อสถานีกรมอุตุนิยมวิทยาไม่ได้' : `ไม่มีสถานีกรมอุตุนิยมวิทยาในระยะ ${MAX_STATION_KM} กม.`
    const time = wind.time ? ` เวลา ${wind.time} น.` : ''
    source = `ค่าพยากรณ์จากแบบจำลอง (Open-Meteo)${time} ไม่ใช่ค่าวัดจริง (${reason})`
  }
  return calm
    ? { value: text('ลมสงบ'), sub: source }
    : { value: formatInt(wind.speed), unit: 'กม./ชม.', sub: `${direction}${source}` }
}
