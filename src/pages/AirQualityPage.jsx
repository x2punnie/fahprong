import { HeartPulse, Recycle } from 'lucide-react'
import PM25Gauge from '../components/PM25Gauge.jsx'
import PmSource from '../components/PmSource.jsx'
import ThaiPmMap from '../components/ThaiPmMap.jsx'
import { formatOneDecimal } from '../logic/format.js'
import { PM25_LEVELS, PM25_UNIT, getPm25Level } from '../logic/pm25Level.js'

const SENSITIVE_GROUP = 'ผู้สูงอายุ เด็ก หญิงตั้งครรภ์ และผู้มีโรคประจำตัว'

/**
 * ตรวจสอบคุณภาพอากาศ — ค่าฝุ่นของพื้นที่ + แผนที่ฝุ่นทั้งประเทศ + คำแนะนำดูแลสุขภาพ + ตารางระดับ
 * มือถือ: ค่าฝุ่น → แผนที่ → คำแนะนำ → ตาราง (เรียงด้วย order เพราะกล่องซ้ายใช้ display: contents)
 * คอมจอกว้าง: ข้อมูลทางซ้าย แผนที่ทางขวา (ค้างไว้ขณะเลื่อน)
 */
export default function AirQualityPage({ air, live, stations, location, onNavigate }) {
  // ค่าวัดจริงจากสถานีใกล้ที่สุดก่อน ถ้าไม่มีสถานีในระยะค่อยใช้ค่าประมาณจากแบบจำลอง
  const value = live ? live.station.pm25 : air.avg24h.pm25
  const level = getPm25Level(value)
  const pm10 = live ? live.station.pm10 : air.avg24h.pm10
  const pm10Missing = live ? 'สถานีนี้ไม่ได้วัด PM10' : 'ไม่มีข้อมูล'

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-semibold tracking-tight lg:text-3xl">คุณภาพอากาศ</h2>

      <div className="flex flex-col gap-4 xl:grid xl:grid-cols-2 xl:items-start xl:gap-8">
        <div className="contents xl:block xl:space-y-4">
          <section className="glass-card order-1 rounded-[1.75rem] p-4 lg:p-5">
            <p className="text-base text-muted">ค่าฝุ่น PM2.5 ของ{location.name} (เฉลี่ย 24 ชม.)</p>
            <div className="mt-1">
              <PM25Gauge value={value} />
            </div>
            <p className="mt-3 text-base text-ink">
              ฝุ่น PM10 (เฉลี่ย 24 ชม.):{' '}
              <span className="font-bold">
                {pm10 === null ? pm10Missing : `${formatOneDecimal(pm10)} ${PM25_UNIT}`}
              </span>
            </p>
            <div className="mt-1">
              <PmSource live={live} stationsStatus={stations.status} />
            </div>
          </section>

          {level && (
            <section
              className="glass-card order-3 rounded-[1.75rem] border-l-4 p-4 lg:p-5"
              style={{ borderLeftColor: level.color }}
            >
              <h3 className="flex items-center gap-2 text-lg font-bold text-ink">
                <HeartPulse aria-hidden="true" className="size-6 shrink-0 text-bad-line" />
                คำแนะนำดูแลสุขภาพ
              </h3>
              <div className="mt-2 space-y-3 text-lg">
                <div>
                  <p className="font-bold text-ink">ประชาชนทั่วไป</p>
                  <p className="text-ink">{level.general}</p>
                </div>
                <div>
                  <p className="font-bold text-ink">{SENSITIVE_GROUP}</p>
                  <p className="text-ink">{level.sensitive}</p>
                </div>
              </div>
            </section>
          )}

          <section className="order-4">
            <h3 className="mb-2 text-lg font-bold">ระดับค่าฝุ่น PM2.5 (เกณฑ์กรมควบคุมมลพิษ)</h3>
            <ul className="glass-card divide-y divide-line overflow-hidden rounded-2xl">
              {PM25_LEVELS.map((item) => {
                const isNow = level?.level === item.level
                return (
                  <li key={item.level} className={`flex items-center gap-3 px-3.5 py-2.5 ${isNow ? 'bg-surface' : ''}`}>
                    <span
                      aria-hidden="true"
                      className="size-5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="min-w-0 flex-1 text-base leading-snug">
                      <span className="font-bold text-ink">{item.label}</span>{' '}
                      <span className="whitespace-nowrap text-muted">{item.range}</span>
                    </span>
                    {isNow && (
                      <span className="shrink-0 rounded-full bg-ink px-2.5 py-0.5 text-sm font-bold text-page">
                        ตอนนี้
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
            <p className="mt-1.5 text-sm text-muted">หน่วย {PM25_UNIT}</p>
          </section>

          <section className="order-5 rounded-[1.75rem] bg-brand-dark p-4 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] lg:p-5">
            <p className="text-lg font-semibold">ช่วยกันลดฝุ่น: ไม่เผาเศษพืชหลังเก็บเกี่ยว</p>
            <button
              type="button"
              onClick={() => onNavigate('noburn')}
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-5 text-lg font-bold text-brand-dark hover:bg-green-50"
            >
              <Recycle aria-hidden="true" className="size-5 shrink-0" />
              ดูวิธีจัดการโดยไม่เผา
            </button>
          </section>
        </div>

        <div className="order-2 xl:sticky xl:top-20">
          <ThaiPmMap highlightCode={location.provinceCode} stations={stations} />
        </div>
      </div>
    </div>
  )
}
