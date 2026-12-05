// แปลงตัวเลขพยากรณ์ → ประโยคคำแนะนำภาษาไทยสั้นๆ
// กฎเหล็ก: ไม่มีประโยคใดแนะนำให้เผา — แนะนำเฉพาะเก็บเกี่ยว ตากผลผลิต และจัดการแบบไม่เผา
import { dayWithDate } from './dates.js'
import { getDayStatus } from './dayStatus.js'
import { formatInt } from './format.js'

const NO_BURN_LINE = 'เศษพืชหลังเก็บเกี่ยว อย่าเผา ใช้วิธีอัดฟาง ไถกลบ หรือทำปุ๋ยหมักแทน'

/**
 * คำแนะนำหน้าหลัก "วันนี้ควรทำอะไรดี?"
 * @returns {{ tone: 'good'|'watch'|'bad', headline: string, lines: string[] }}
 */
export function buildHomeAdvice(daily, pmLevel) {
  const [today, tomorrow] = daily
  const todayStatus = getDayStatus(today)
  const tomorrowStatus = tomorrow ? getDayStatus(tomorrow) : null

  let tone
  let headline
  if (todayStatus === 'bad') {
    tone = 'bad'
    headline = 'วันนี้มีโอกาสฝนตกสูง ไม่ควรตากผลผลิต ควรเก็บผลผลิตไว้ในที่ร่ม'
  } else if (tomorrowStatus === 'bad') {
    tone = 'watch'
    headline =
      'พรุ่งนี้มีโอกาสฝนตกสูง ควรรีบเก็บเกี่ยว และเก็บผลผลิตที่ตากไว้ให้เสร็จภายในวันนี้'
  } else if (todayStatus === 'watch') {
    tone = 'watch'
    headline = 'วันนี้อาจมีฝน ถ้าจะตากผลผลิต ควรเตรียมผ้าใบไว้คลุม'
  } else if (tomorrowStatus === 'watch') {
    tone = 'good'
    headline =
      'วันนี้อากาศดี เหมาะกับการเก็บเกี่ยวและตากผลผลิต แต่พรุ่งนี้อาจมีฝน ควรเตรียมผ้าใบไว้'
  } else {
    tone = 'good'
    headline = tomorrow
      ? 'วันนี้และพรุ่งนี้อากาศดี เหมาะกับการเก็บเกี่ยวและตากผลผลิต'
      : 'วันนี้อากาศดี เหมาะกับการเก็บเกี่ยวและตากผลผลิต'
  }

  const lines = []
  lines.push(
    tomorrow
      ? `โอกาสฝนตก วันนี้ ${formatInt(today.rainChance)}% พรุ่งนี้ ${formatInt(tomorrow.rainChance)}%`
      : `โอกาสฝนตกวันนี้ ${formatInt(today.rainChance)}%`,
  )

  if (todayStatus !== 'good') {
    const nextGoodIndex = daily.findIndex((day, i) => i > 0 && getDayStatus(day) === 'good')
    lines.push(
      nextGoodIndex > 0
        ? `วันที่อากาศดีถัดไป คือ ${dayWithDate(daily[nextGoodIndex].date, nextGoodIndex)}`
        : `ช่วง ${daily.length} วันนี้ยังไม่มีวันที่อากาศดี ควรติดตามพยากรณ์ต่อ`,
    )
  }

  lines.push(pmLevel ? pmLevel.homeLine : 'ยังไม่มีข้อมูลค่าฝุ่นสำหรับพื้นที่นี้')
  lines.push(NO_BURN_LINE)

  return { tone, headline, lines }
}

/**
 * คำแนะนำผลการวางแผนเก็บเกี่ยว
 * @param {{found: boolean, startIndex?: number, days?: Array}} result จาก findHarvestWindow
 */
export function buildHarvestAdvice(result, crop) {
  const noBurn = `หลังเก็บเกี่ยว อย่าเผา${crop.residue} ดูวิธีจัดการโดยไม่เผา ที่เมนู "ไม่เผา"`

  if (!result.found) {
    const headline = 'ช่วงนี้ยังไม่มีวันอากาศดีติดกันพอ ควรติดตามพยากรณ์ต่อ'
    const reason = `${crop.name}ต้องใช้วันอากาศดีติดกัน ${crop.requiredDays} วัน`
    return { found: false, headline, schedule: [], notes: [reason, noBurn] }
  }

  const schedule = result.days.map((day, i) => {
    const index = result.startIndex + i
    return {
      date: day.date,
      label: dayWithDate(day.date, index),
      task: crop.steps[i] ?? crop.steps.at(-1),
      rainChance: day.rainChance,
    }
  })

  const headline = `ช่วงที่แนะนำ: ${schedule[0].label} ถึง ${schedule.at(-1).label}`
  const forecastNote = 'พยากรณ์อากาศอาจเปลี่ยนได้ ควรเปิดดูอีกครั้งก่อนวันเก็บเกี่ยว'

  return {
    found: true,
    headline,
    schedule,
    notes: [forecastNote, noBurn],
  }
}
