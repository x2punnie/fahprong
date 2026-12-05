/**
 * ฉากท้องฟ้าของวันนี้ — วาดจากข้อมูลจริง ไม่ใช่ภาพตกแต่งเฉยๆ
 * - สีฟ้า/ดวงอาทิตย์/เมฆ/ฝน ตามรหัสสภาพอากาศ (weather_code) ของวันนี้
 * - หมอกขมุกขมัวหนาขึ้นตามระดับค่าฝุ่น PM2.5 (ระดับ 1 ไม่มีหมอก → ระดับ 5 หมอกหนา)
 * - ขอบล่างเป็นต้นข้าวไหวลม
 * ทุกชั้นเป็นแค่ภาพประกอบ (aria-hidden) ข้อมูลจริงอยู่ในเนื้อหาด้านหน้า
 */

// ความหนาของหมอกตามระดับฝุ่น 1–5
const HAZE_BY_LEVEL = { 1: 0, 2: 0.1, 3: 0.24, 4: 0.4, 5: 0.56 }

// ตำแหน่ง/ความเร็วของเมฆแต่ละก้อน (delay ติดลบ = เริ่มจากกลางทาง ไม่ต้องรอเมฆลอยเข้ามา)
const CLOUDS = [
  { top: '7%', duration: 96, delay: -22, scale: 1 },
  { top: '24%', duration: 128, delay: -80, scale: 0.8 },
  { top: '3%', duration: 150, delay: -118, scale: 0.9 },
  { top: '33%', duration: 112, delay: -48, scale: 0.7 },
]

function skyKind(code) {
  if (code === 0 || code === 1 || code === 2) return 'clear'
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95 && code <= 99)) return 'rain'
  return 'cloudy'
}

function cloudCount(code, kind) {
  if (kind === 'clear') return code === 0 ? 0 : 2
  return CLOUDS.length
}

export default function SkyScene({ weatherCode, pmLevel, className = '', children }) {
  const kind = skyKind(weatherCode)
  const haze = HAZE_BY_LEVEL[pmLevel] ?? 0
  const clouds = CLOUDS.slice(0, cloudCount(weatherCode, kind))

  return (
    <div data-sky={kind} className={`sky ${className}`} style={{ '--haze-level': haze }}>
      <div aria-hidden="true">
        <div className="sky-bg" />
        {/* ดวงอาทิตย์อยู่มุมขวาบน แกนสว่างต้องไม่อยู่หลังตัวหนังสือ (บนจอกว้างอยู่หลังการ์ดกระจก) */}
        <div className="sky-sun -top-44 -right-36 size-[24rem] sm:-top-56 sm:-right-36 sm:size-[30rem] lg:-top-60 lg:-right-36 lg:size-[34rem] xl:-top-52 xl:-right-20 xl:size-[40rem]" />
        {clouds.map((cloud) => (
          <div
            key={cloud.top}
            className="sky-cloud"
            style={{
              top: cloud.top,
              scale: cloud.scale,
              '--duration': `${cloud.duration}s`,
              '--delay': `${cloud.delay}s`,
            }}
          />
        ))}
        <div className="sky-field" />
        {kind === 'rain' && <div className="sky-rain" />}
        <div className="sky-haze" />
      </div>
      {children}
    </div>
  )
}
