// ติดตั้งเมนูปุ่มใหญ่ใต้แชทให้ผู้ใช้ทุกคน (รันครั้งเดียว หรือรันใหม่เมื่อเปลี่ยนรูป/ปุ่ม — เมนูเก่าจะถูกลบให้)
// node --env-file=.env.local scripts/line/setup-richmenu.mjs
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { RICH_MENU, RICH_MENU_NAME } from './richMenu.js'

const IMAGE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'richmenu.png')
const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
if (!token) {
  console.error('ไม่พบ LINE_CHANNEL_ACCESS_TOKEN — ใส่ไว้ในไฟล์ .env.local แล้วรันด้วย node --env-file=.env.local ...')
  process.exit(1)
}

async function line(url, { method = 'GET', json, body, contentType } = {}) {
  const headers = { Authorization: `Bearer ${token}` }
  if (json !== undefined) headers['Content-Type'] = 'application/json'
  if (contentType) headers['Content-Type'] = contentType
  const response = await fetch(url, { method, headers, body: json !== undefined ? JSON.stringify(json) : body })
  const text = await response.text()
  if (!response.ok) throw new Error(`${method} ${url} → HTTP ${response.status}: ${text}`)
  return text ? JSON.parse(text) : null
}

const API = 'https://api.line.me/v2/bot'

await line(`${API}/richmenu/validate`, { method: 'POST', json: RICH_MENU })
console.log('1/4 ตรวจโครงเมนูผ่าน')

const { richmenus } = await line(`${API}/richmenu/list`)
const oldMenus = richmenus.filter((menu) => menu.name === RICH_MENU_NAME)

const { richMenuId } = await line(`${API}/richmenu`, { method: 'POST', json: RICH_MENU })
console.log(`2/4 สร้างเมนูแล้ว: ${richMenuId}`)

await line(`https://api-data.line.me/v2/bot/richmenu/${richMenuId}/content`, {
  method: 'POST',
  body: readFileSync(IMAGE),
  contentType: 'image/png',
})
console.log('3/4 อัปโหลดรูปแล้ว')

await line(`${API}/user/all/richmenu/${richMenuId}`, { method: 'POST' })
console.log('4/4 ตั้งเป็นเมนูของทุกคนแล้ว')

for (const menu of oldMenus) {
  await line(`${API}/richmenu/${menu.richMenuId}`, { method: 'DELETE' })
  console.log(`ลบเมนูเก่า: ${menu.richMenuId}`)
}
console.log('เสร็จแล้ว ปิดแล้วเปิดห้องแชทบอทใหม่ จะเห็นเมนูด้านล่าง')
