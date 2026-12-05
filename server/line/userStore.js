// เก็บผู้ใช้ LINE bot ใน Supabase (ตาราง line_users) ผ่าน REST API
// ใช้ secret key ฝั่ง server เท่านั้น (ตารางเปิด RLS ไม่มี policy คนนอกอ่าน/เขียนไม่ได้)
// เก็บเท่าที่จำเป็น: LINE user id + พิกัดปัดเหลือ 2 ตำแหน่ง (~1 กม.) ไม่เก็บชื่อ/ที่อยู่
const SUPABASE_URL = 'https://pvmtmzvmwygvjsxiprit.supabase.co'
const TABLE_URL = `${SUPABASE_URL}/rest/v1/line_users`
const REQUEST_TIMEOUT_MS = 8000
const PAGE_SIZE = 1000

/** LINE user id ของแชท 1:1 = 'U' + ตัวอักษรฐานสิบหก 32 ตัว */
export const isLineUserId = (value) => typeof value === 'string' && /^U[0-9a-f]{32}$/.test(value)

/** ปัดพิกัดเหลือ 2 ตำแหน่ง (เท่ากับที่หน้าเว็บส่งไปขอพยากรณ์) */
export const roundCoord = (value) => Math.round(value * 100) / 100

async function rest(query, { method = 'GET', body, prefer } = {}) {
  const key = process.env.SUPABASE_SECRET_KEY
  if (!key) throw new Error('ยังไม่ได้ตั้งค่า SUPABASE_SECRET_KEY')
  const headers = { apikey: key, 'Content-Type': 'application/json' }
  if (prefer) headers.Prefer = prefer
  const response = await fetch(`${TABLE_URL}${query}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`Supabase HTTP ${response.status}: ${text}`)
  // return=minimal ตอบกลับแบบไม่มีเนื้อหา (201/204)
  return text ? JSON.parse(text) : null
}

const byId = (userId) => `user_id=eq.${encodeURIComponent(userId)}`

/** @returns {Promise<{ user_id: string, lat: number, lon: number } | null>} */
export async function getUser(userId) {
  const rows = await rest(`?${byId(userId)}&select=user_id,lat,lon`)
  return rows[0] ?? null
}

/** บันทึก/เปลี่ยนตำแหน่ง (มีอยู่แล้วก็อัปเดต ค่าอื่นเช่นวันที่แจ้งเตือนล่าสุดคงเดิม) */
export async function saveLocation(userId, lat, lon) {
  await rest('?on_conflict=user_id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: { user_id: userId, lat: roundCoord(lat), lon: roundCoord(lon), updated_at: new Date().toISOString() },
  })
}

/** ผู้ใช้บล็อก/ลบบอท → ลบข้อมูลทิ้ง */
export async function deleteUser(userId) {
  await rest(`?${byId(userId)}`, { method: 'DELETE', prefer: 'return=minimal' })
}

/** ผู้ใช้ทั้งหมด (ดึงทีละหน้า หน้าละ 1000 คน) */
export async function listUsers() {
  const users = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const rows = await rest(
      `?select=user_id,lat,lon,last_alert_on&order=user_id&limit=${PAGE_SIZE}&offset=${offset}`,
    )
    users.push(...rows)
    if (rows.length < PAGE_SIZE) return users
  }
}

/**
 * จองสิทธิ์ส่งแจ้งเตือนของวัน date ให้ผู้ใช้คนนี้ — ได้ true เฉพาะครั้งแรก
 * ถ้าตัวตั้งเวลารันซ้ำหรือรันซ้อนกัน รอบหลังจะได้ false จึงไม่ส่งซ้ำ
 */
export async function claimAlert(userId, date) {
  const rows = await rest(`?${byId(userId)}&or=(last_alert_on.is.null,last_alert_on.neq.${date})`, {
    method: 'PATCH',
    prefer: 'return=representation',
    body: { last_alert_on: date },
  })
  return rows.length === 1
}

/** ส่งไม่สำเร็จ → คืนค่าเดิม เพื่อให้รอบถัดไปส่งได้ */
export async function releaseAlert(userId, date, previous) {
  await rest(`?${byId(userId)}&last_alert_on=eq.${date}`, {
    method: 'PATCH',
    prefer: 'return=minimal',
    body: { last_alert_on: previous ?? null },
  })
}
