// หน้าตาข้อความของ LINE bot — การ์ดสี (Flex Message) ตัวใหญ่ อ่านง่ายสำหรับผู้สูงอายุ
// สีสถานะตรงกับหน้าเว็บ: เขียว = เหมาะเก็บเกี่ยว / เหลือง = ระวังฝน / แดง = เสี่ยงฝน
// ห้ามมีอีโมจิ และไม่มีข้อความใดแนะนำให้เผา
import { CROP_RULES, READINESS } from '../../src/data/cropRules.js'
import { MAX_STATION_KM } from '../../src/api/air4thai.js'
import { buildHarvestAdvice, buildHomeAdvice } from '../../src/logic/adviceText.js'
import { dayName, longDate, shortDate } from '../../src/logic/dates.js'
import { DAY_STATUS, getDayStatus } from '../../src/logic/dayStatus.js'
import { formatInt, formatOneDecimal } from '../../src/logic/format.js'
import { PM25_UNIT, getPm25Level } from '../../src/logic/pm25Level.js'

export const WEB_URL = 'https://fahprong.vercel.app/'

/** ข้อความที่ปุ่มเมนู (rich menu) ส่งเข้ามา — ใช้ทั้งในเมนูและในปุ่มลัด */
export const MENU = {
  week: 'อากาศ 7 วัน',
  dust: 'ฝุ่นวันนี้',
  harvest: 'วันเก็บเกี่ยว',
  location: 'เปลี่ยนตำแหน่ง',
}

const INK = '#1C1917'
const MUTED = '#57534E'
const LINE_COLOR = '#E7E5E4'
const BRAND = '#166534'
// สีเดียวกับป้ายสถานะในเว็บ (green-700 / amber-400 / red-700)
const TONE = {
  good: { bg: '#15803D', fg: '#FFFFFF' },
  watch: { bg: '#FBBF24', fg: '#000000' },
  bad: { bg: '#B91C1C', fg: '#FFFFFF' },
  brand: { bg: BRAND, fg: '#FFFFFF' },
}
const SENSITIVE_GROUP = 'ผู้สูงอายุ เด็ก หญิงตั้งครรภ์ และผู้มีโรคประจำตัว'
const LOCATION_BUTTON = 'ส่งตำแหน่งแปลง'

// ---------- ชิ้นส่วนการ์ด ----------

const text = (value, options = {}) => ({ type: 'text', text: value, wrap: true, color: INK, size: 'lg', ...options })
const muted = (value, options = {}) => text(value, { size: 'md', color: MUTED, ...options })
const separator = () => ({ type: 'separator', color: LINE_COLOR })
const column = (contents, options = {}) => ({ type: 'box', layout: 'vertical', contents, ...options })
const row = (contents, options = {}) => ({ type: 'box', layout: 'horizontal', contents, ...options })

/** ป้ายสีขนาดพอดีตัวอักษร */
const chip = (label, tone) =>
  row([text(label, { size: 'md', weight: 'bold', color: tone.fg, wrap: false })], {
    flex: 0,
    backgroundColor: tone.bg,
    cornerRadius: 'xl',
    paddingStart: 'md',
    paddingEnd: 'md',
    paddingTop: 'xs',
    paddingBottom: 'xs',
  })

const uriButton = (label, uri) => ({
  type: 'button',
  style: 'primary',
  color: BRAND,
  height: 'sm',
  action: { type: 'uri', label, uri },
})

const messageButton = (label, messageText) => ({
  type: 'button',
  style: 'primary',
  color: BRAND,
  height: 'sm',
  action: { type: 'message', label, text: messageText },
})

function card({ altText, title, subtitle, tone = TONE.brand, body, footer }) {
  const header = [text(title, { size: 'xl', weight: 'bold', color: tone.fg })]
  if (subtitle) header.push(text(subtitle, { size: 'md', color: tone.fg }))
  const bubble = {
    type: 'bubble',
    size: 'giga',
    header: column(header, { backgroundColor: tone.bg, paddingAll: 'lg' }),
    body: column(body, { spacing: 'md', paddingAll: 'lg' }),
  }
  if (footer?.length) bubble.footer = column(footer, { spacing: 'sm', paddingAll: 'lg' })
  return { type: 'flex', altText, contents: bubble }
}

const plain = (value, quickReply) => (quickReply ? { type: 'text', text: value, quickReply } : { type: 'text', text: value })

const quickReply = (actions) => ({ items: actions.map((action) => ({ type: 'action', action })) })

const locationQuickReply = () => quickReply([{ type: 'location', label: LOCATION_BUTTON }])

const menuQuickReply = () =>
  quickReply(Object.values(MENU).map((label) => ({ type: 'message', label, text: label })))

// ---------- ข้อความทักทาย / ขอตำแหน่ง / ช่วยเหลือ ----------

export function welcomeMessages() {
  return [
    plain('สวัสดีครับ ฟ้าโปร่งช่วยบอกวันที่เหมาะกับการเก็บเกี่ยวและตากผลผลิต พร้อมค่าฝุ่นในพื้นที่ของคุณ'),
    askLocationMessage('เริ่มใช้งาน: กดปุ่ม "ส่งตำแหน่งแปลง" ด้านล่าง แล้วเลือกตำแหน่งแปลงนาหรือไร่ของคุณ'),
  ]
}

export function askLocationMessage(
  intro = 'ส่งตำแหน่งแปลงนาหรือไร่ของคุณก่อน โดยกดปุ่ม "ส่งตำแหน่งแปลง" ด้านล่าง',
) {
  return plain(`${intro}\n(ปุ่มนี้ใช้ได้ในแอป LINE บนมือถือ)`, locationQuickReply())
}

export function changeLocationMessage() {
  return askLocationMessage('กดปุ่ม "ส่งตำแหน่งแปลง" ด้านล่าง แล้วเลือกตำแหน่งแปลงใหม่')
}

export function locationSavedMessage() {
  return plain(
    'บันทึกตำแหน่งแปลงแล้ว ถ้าพรุ่งนี้มีโอกาสฝนตกสูง หรือค่าฝุ่นสูง จะส่งข้อความเตือนตอนเย็นราว 6 โมง',
  )
}

export function helpMessage() {
  return plain('กดปุ่มเมนูด้านล่างได้เลย', menuQuickReply())
}

export function errorMessage() {
  return plain('ตอนนี้ระบบดึงข้อมูลไม่ได้ ลองกดใหม่อีกครั้งในอีกสักครู่')
}

// ---------- วันนี้ควรทำอะไรดี (ส่งหลังบันทึกตำแหน่ง) ----------

export function todayCard(weather, reading) {
  const advice = buildHomeAdvice(weather.daily, getPm25Level(reading?.pm25))
  return card({
    altText: advice.headline,
    title: 'วันนี้ควรทำอะไรดี',
    subtitle: longDate(weather.daily[0].date),
    tone: TONE[advice.tone],
    body: [
      text(advice.headline, { weight: 'bold' }),
      separator(),
      ...advice.lines.map((line) => text(line, { size: 'md' })),
    ],
  })
}

// ---------- อากาศ 7 วัน ----------

function dayRow(day, index) {
  const status = getDayStatus(day)
  const tone = TONE[status]
  return row(
    [
      column([], { width: '6px', backgroundColor: tone.bg, cornerRadius: 'sm' }),
      column(
        [
          row(
            [
              text(`${dayName(day.date, index)} ${shortDate(day.date)}`, { weight: 'bold', flex: 1 }),
              chip(DAY_STATUS[status].shortLabel, tone),
            ],
            { spacing: 'sm', alignItems: 'center' },
          ),
          muted(`โอกาสฝน ${formatInt(day.rainChance)}% (${formatOneDecimal(day.rainSum)} มม.)`),
          muted(`อุณหภูมิ สูง ${formatInt(day.tempMax)}° / ต่ำ ${formatInt(day.tempMin)}°`),
        ],
        { flex: 1, spacing: 'xs' },
      ),
    ],
    { spacing: 'md' },
  )
}

export function weekCard(weather) {
  const days = weather.daily.slice(0, 7)
  const body = []
  days.forEach((day, index) => {
    if (index > 0) body.push(separator())
    body.push(dayRow(day, index))
  })
  body.push(separator(), muted('สีเขียว = เหมาะเก็บเกี่ยว / ตาก, สีเหลือง = ระวังฝน, สีแดง = เสี่ยงฝน', { size: 'sm' }))
  const good = days.filter((day) => getDayStatus(day) === 'good').length
  return card({
    altText: `อากาศ 7 วัน: วันที่เหมาะเก็บเกี่ยว ${good} วัน`,
    title: 'อากาศ 7 วัน',
    subtitle: 'ตำแหน่งแปลงของคุณ',
    body,
  })
}

// ---------- ค่าฝุ่นวันนี้ ----------

/** ที่มาของค่าฝุ่น — ข้อความเดียวกับใต้ตัวเลขในเว็บ (src/components/PmSource.jsx) */
function describeSource(reading) {
  if (reading.kind === 'station') {
    const distance = reading.km < 1 ? 'ไม่ถึง 1' : Math.round(reading.km)
    return `วัดจริงที่${reading.station.name.trim()} ห่าง ${distance} กม. อัปเดต ${reading.time} น.`
  }
  const reason =
    reading.reason === 'offline' ? 'เชื่อมต่อสถานีวัดของกรมควบคุมมลพิษไม่ได้' : `ไม่มีสถานีวัดในระยะ ${MAX_STATION_KM} กม.`
  const time = reading.time ? ` อัปเดต ${reading.time} น.` : ''
  return `ค่าประมาณจากแบบจำลองพยากรณ์${time} (${reason})`
}

export function dustCard(reading) {
  const level = getPm25Level(reading?.pm25)
  if (!level) {
    return card({
      altText: 'ยังไม่มีข้อมูลค่าฝุ่นสำหรับพื้นที่นี้',
      title: 'ค่าฝุ่น PM2.5 วันนี้',
      body: [text('ยังไม่มีข้อมูลค่าฝุ่นสำหรับพื้นที่นี้ ลองใหม่อีกครั้งภายหลัง')],
    })
  }
  const value = formatOneDecimal(reading.pm25)
  return card({
    altText: `ค่าฝุ่น PM2.5 วันนี้ ${value} ${PM25_UNIT} ระดับ${level.label}`,
    title: 'ค่าฝุ่น PM2.5 วันนี้',
    subtitle: 'เฉลี่ย 24 ชม.',
    tone: { bg: level.color, fg: '#000000' },
    body: [
      row([text(value, { size: '3xl', weight: 'bold', flex: 0 }), muted(PM25_UNIT, { gravity: 'bottom' })], {
        spacing: 'sm',
      }),
      row([chip(level.label, { bg: level.color, fg: '#000000' }), column([])]),
      separator(),
      text('ประชาชนทั่วไป', { size: 'md', weight: 'bold' }),
      text(level.general, { size: 'md' }),
      text(SENSITIVE_GROUP, { size: 'md', weight: 'bold' }),
      text(level.sensitive, { size: 'md' }),
      separator(),
      muted(describeSource(reading), { size: 'sm' }),
    ],
  })
}

// ---------- วันเก็บเกี่ยว (ถามพืช → ถามความพร้อม → การ์ดผล) ----------

export function cropQuestion() {
  return plain(
    'ปลูกอะไร? กดเลือกด้านล่าง',
    quickReply(
      CROP_RULES.map((crop) => ({ type: 'postback', label: crop.name, data: `crop=${crop.id}`, displayText: crop.name })),
    ),
  )
}

export function readinessQuestion(crop) {
  return plain(
    `${crop.name} พร้อมเก็บเกี่ยวหรือยัง? กดเลือกด้านล่าง`,
    quickReply(
      READINESS.map((item) => ({
        type: 'postback',
        label: item.label,
        data: `crop=${crop.id}&ready=${item.id}`,
        displayText: item.label,
      })),
    ),
  )
}

export function harvestCard(result, crop, readiness) {
  const advice = buildHarvestAdvice(result, crop)
  const body = [text(advice.headline, { weight: 'bold' })]
  for (const item of advice.schedule) {
    body.push(
      separator(),
      text(item.label, { weight: 'bold' }),
      text(item.task, { size: 'md' }),
      muted(`โอกาสฝน ${formatInt(item.rainChance)}%`),
    )
  }
  // ข้อความ "ดูที่เมนู ไม่เผา" ของเว็บใช้ในแชทไม่ได้ → ใช้ปุ่มเปิดหน้าวิธีไม่เผาในเว็บแทน
  body.push(separator(), text(advice.notes[0], { size: 'md' }), text(`หลังเก็บเกี่ยว อย่าเผา${crop.residue}`, { size: 'md', weight: 'bold' }))
  return card({
    altText: advice.headline,
    title: 'วางแผนเก็บเกี่ยว',
    subtitle: `${crop.name} / ${readiness.label}`,
    tone: advice.found ? TONE.good : TONE.watch,
    body,
    footer: [uriButton('วิธีจัดการโดยไม่เผา', `${WEB_URL}#noburn`)],
  })
}

// ---------- แจ้งเตือนตอนเย็น (push) ----------

/**
 * @param day พยากรณ์ของพรุ่งนี้
 * @param {{ rain: boolean, pm25: number|null }} reasons rain = พรุ่งนี้เป็นวันแดง / pm25 = ค่าฝุ่นพยากรณ์ถ้าถึงระดับ 4 ขึ้นไป
 */
export function alertCard(day, { rain, pm25 }) {
  const level = pm25 === null ? null : getPm25Level(pm25)
  const body = []
  const summary = []

  if (rain) {
    summary.push('พรุ่งนี้มีโอกาสฝนตกสูง')
    body.push(
      text('พรุ่งนี้มีโอกาสฝนตกสูง ไม่ควรเก็บเกี่ยวหรือตากผลผลิต', { weight: 'bold' }),
      muted(`โอกาสฝน ${formatInt(day.rainChance)}% (${formatOneDecimal(day.rainSum)} มม.)`),
      text('เก็บผลผลิตที่ตากไว้เข้าที่ร่ม หรือคลุมผ้าใบให้มิดชิดตั้งแต่คืนนี้', { size: 'md' }),
    )
  }

  if (level) {
    summary.push(`ค่าฝุ่นพรุ่งนี้ระดับ${level.label}`)
    if (body.length) body.push(separator())
    body.push(
      text(`ค่าฝุ่น PM2.5 พรุ่งนี้ ระดับ${level.label}`, { weight: 'bold' }),
      muted(`คาดการณ์ประมาณ ${formatOneDecimal(pm25)} ${PM25_UNIT} (เฉลี่ย 24 ชม.)`),
      text(level.general, { size: 'md' }),
      text('เศษพืชหลังเก็บเกี่ยว อย่าเผา ใช้วิธีอัดฟาง ไถกลบ หรือทำปุ๋ยหมักแทน', { size: 'md' }),
    )
  }

  return card({
    altText: `แจ้งเตือน: ${summary.join(' และ')}`,
    title: 'แจ้งเตือนพรุ่งนี้',
    subtitle: longDate(day.date),
    tone: rain ? TONE.bad : { bg: level.color, fg: '#000000' },
    body,
    footer: [messageButton('ดูอากาศ 7 วัน', MENU.week)],
  })
}
