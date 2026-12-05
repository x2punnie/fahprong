// สร้างรูปเมนูปุ่มใหญ่ใต้แชท LINE (rich menu) 2500x1686 = ปุ่ม 2x2
// รันครั้งเดียวตอนเปลี่ยนหน้าตาเมนู: node scripts/line/make-richmenu-image.mjs
// วาดด้วย HTML + ไอคอน lucide (ชุดเดียวกับเว็บ) แล้วให้ Microsoft Edge แบบไม่เปิดหน้าต่างถ่ายรูปเก็บเป็น richmenu.png
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { MENU } from '../../server/line/messages.js'
import { RICH_MENU_SIZE } from './richMenu.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const OUTPUT = path.join(HERE, 'richmenu.png')
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'

async function iconSvg(name) {
  const iconFile = path.join(HERE, '../../node_modules/lucide-react/dist/esm/icons', `${name}.mjs`)
  const { __iconData } = await import(pathToFileURL(iconFile).href)
  const children = __iconData.node
    .map(([tag, attrs]) => {
      const attributes = Object.entries(attrs)
        .filter(([key]) => key !== 'key')
        .map(([key, value]) => `${key}="${value}"`)
        .join(' ')
      return `<${tag} ${attributes}/>`
    })
    .join('')
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${children}</svg>`
}

// ลำดับเดียวกับพื้นที่กดใน richMenu.js: ซ้ายบน ขวาบน ซ้ายล่าง ขวาล่าง
const BUTTONS = [
  { label: MENU.week, icon: 'calendar-days' },
  { label: MENU.dust, icon: 'wind' },
  { label: MENU.harvest, icon: 'wheat' },
  { label: MENU.location, icon: 'map-pin' },
]

const cells = await Promise.all(
  BUTTONS.map(async (button) => `<div class="cell">${await iconSvg(button.icon)}<span>${button.label}</span></div>`),
)

const html = `<!doctype html>
<html lang="th"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@700&display=block" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; }
  html, body { width: ${RICH_MENU_SIZE.width}px; height: ${RICH_MENU_SIZE.height}px; overflow: hidden; background: #faf8f2; }
  body {
    display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr;
    gap: 24px; padding: 24px;
    font-family: 'IBM Plex Sans Thai', 'Leelawadee UI', sans-serif;
  }
  .cell {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 48px;
    border-radius: 56px; background: #166534; color: #ffffff;
  }
  svg { width: 330px; height: 330px; }
  span { font-size: 150px; font-weight: 700; line-height: 1; }
</style></head>
<body>${cells.join('')}</body></html>`

const htmlFile = path.join(tmpdir(), 'fahprong-richmenu.html')
writeFileSync(htmlFile, html)

if (!existsSync(EDGE)) throw new Error(`ไม่พบ Microsoft Edge ที่ ${EDGE}`)
// Edge แบบไม่เปิดหน้าต่างให้พื้นที่หน้าเว็บเตี้ยกว่าขนาดหน้าต่าง → ถ่ายให้สูงกว่าที่ต้องการ แล้วค่อยตัดส่วนบนให้พอดี
const SHOT_HEIGHT = RICH_MENU_SIZE.height + 400
const rawShot = path.join(tmpdir(), 'fahprong-richmenu-raw.png')
execFileSync(EDGE, [
  '--headless=new',
  // โปรไฟล์แยก ไม่งั้นถ้าเปิด Edge ค้างไว้ คำสั่งจะไปเข้าหน้าต่างเดิมแล้วไม่ถ่ายรูป
  `--user-data-dir=${path.join(tmpdir(), 'fahprong-richmenu-edge')}`,
  '--no-first-run',
  '--disable-gpu',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  `--window-size=${RICH_MENU_SIZE.width},${SHOT_HEIGHT}`,
  '--virtual-time-budget=10000',
  `--screenshot=${rawShot}`,
  pathToFileURL(htmlFile).href,
])

// ตัดเอาเฉพาะ 2500x1686 มุมซ้ายบน ด้วย System.Drawing ของ Windows (ไม่ต้องลงโปรแกรมเพิ่ม)
const crop = [
  'Add-Type -AssemblyName System.Drawing',
  `$src = [System.Drawing.Bitmap]::FromFile('${rawShot}')`,
  `$rect = New-Object System.Drawing.Rectangle 0, 0, ${RICH_MENU_SIZE.width}, ${RICH_MENU_SIZE.height}`,
  '$out = $src.Clone($rect, $src.PixelFormat)',
  `$out.Save('${OUTPUT}', [System.Drawing.Imaging.ImageFormat]::Png)`,
  '$out.Dispose(); $src.Dispose()',
].join('; ')
execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', crop])

// ตรวจขนาดจากหัวไฟล์ PNG (ความกว้าง/สูงอยู่ที่ byte 16-23)
const png = readFileSync(OUTPUT)
const width = png.readUInt32BE(16)
const height = png.readUInt32BE(20)
const { size } = statSync(OUTPUT)
console.log(`บันทึกรูปแล้ว: ${OUTPUT} (${width}x${height}, ${Math.round(size / 1024)} KB)`)
if (width !== RICH_MENU_SIZE.width || height !== RICH_MENU_SIZE.height) throw new Error('ขนาดรูปไม่ตรงกับเมนู')
if (size > 1024 * 1024) throw new Error('รูปใหญ่เกิน 1 MB (LINE รับไม่เกิน 1 MB)')
