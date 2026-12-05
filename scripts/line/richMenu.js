// โครงเมนูปุ่มใหญ่ใต้แชท (rich menu) — ปุ่ม 2x2 กดแล้วส่งข้อความเดียวกับปุ่มลัดในบอท
import { MENU } from '../../server/line/messages.js'

export const RICH_MENU_NAME = 'fahprong-main'
export const RICH_MENU_SIZE = { width: 2500, height: 1686 }

const HALF_W = RICH_MENU_SIZE.width / 2
const HALF_H = RICH_MENU_SIZE.height / 2

const area = (x, y, label) => ({
  bounds: { x, y, width: HALF_W, height: HALF_H },
  action: { type: 'message', label, text: label },
})

export const RICH_MENU = {
  size: RICH_MENU_SIZE,
  selected: true,
  name: RICH_MENU_NAME,
  chatBarText: 'เมนู',
  // ซ้ายบน ขวาบน ซ้ายล่าง ขวาล่าง (ตรงกับรูป richmenu.png)
  areas: [
    area(0, 0, MENU.week),
    area(HALF_W, 0, MENU.dust),
    area(0, HALF_H, MENU.harvest),
    area(HALF_W, HALF_H, MENU.location),
  ],
}
