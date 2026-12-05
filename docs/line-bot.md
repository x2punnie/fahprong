# LINE bot ฟ้าโปร่ง — ขั้นตอนเปิดใช้งาน

บอททำอะไรได้

- แอดเพื่อน แล้วกด "ส่งตำแหน่งแปลง" ครั้งเดียว
- เมนูปุ่มใหญ่ใต้แชท 4 ปุ่ม: อากาศ 7 วัน / ฝุ่นวันนี้ / วันเก็บเกี่ยว / เปลี่ยนตำแหน่ง (กดแล้วบอทตอบ ไม่นับโควตา)
- ทุกวันราว 18:00-18:15 น. ส่งเตือนเฉพาะคนที่พรุ่งนี้เป็นวันแดง (เสี่ยงฝน) หรือค่าฝุ่นพรุ่งนี้ถึงระดับ 4 ขึ้นไป
- บล็อกบอท = ลบข้อมูลของคนนั้นทิ้ง (เก็บแค่ LINE user id + พิกัดปัดเหลือ ~1 กม.)

ข้อจำกัดแพ็กฟรี: LINE OA ส่งแจ้งเตือนเองได้ 300 ข้อความ/เดือน ถ้าเต็ม แจ้งเตือนหยุดจนขึ้นเดือนใหม่ แต่ปุ่มเมนูยังใช้ได้

ชื่อเมนูในหน้าเว็บของ LINE / Supabase / Vercel อาจต่างจากที่เขียนไว้เล็กน้อย

---

## 1. สร้าง LINE Official Account + เปิด Messaging API

1. เข้า https://manager.line.biz แล้วสร้างบัญชี LINE Official Account (แพ็กฟรี) ตั้งชื่อ เช่น "ฟ้าโปร่ง"
2. ในหน้าบัญชีนั้น: ตั้งค่า (Settings) → Messaging API → กด "ใช้ Messaging API" (Enable) → สร้าง/เลือก Provider
3. ตั้งค่าการตอบกลับ (Response settings):
   - ปิด "ข้อความตอบกลับอัตโนมัติ" (Auto-response) และ "ข้อความทักทาย" (Greeting message) — ไม่งั้นจะตอบซ้อนกับบอท
   - เปิด Webhook
4. เข้า https://developers.line.biz/console เลือก channel ของบัญชีนี้
   - แท็บ Basic settings → คัดลอก **Channel secret**
   - แท็บ Messaging API → ด้านล่างสุด กด Issue ที่ **Channel access token (long-lived)** → คัดลอก

## 2. คัดลอก Secret key ของ Supabase

เข้า https://supabase.com/dashboard/project/pvmtmzvmwygvjsxiprit/settings/api-keys
→ ส่วน Secret keys → คัดลอก key ที่ขึ้นต้นด้วย `sb_secret_` (ถ้ายังไม่มี กดสร้างใหม่)

ห้ามเอา key นี้ไปใส่ในหน้าเว็บหรือส่งให้ใคร

## 3. ใส่ key ใน Vercel

Vercel → โปรเจกต์ fahprong → Settings → Environment Variables → เพิ่ม 4 ตัว (เลือก Production):

| ชื่อ | ค่า |
|---|---|
| `LINE_CHANNEL_SECRET` | Channel secret จากข้อ 1 |
| `LINE_CHANNEL_ACCESS_TOKEN` | Channel access token จากข้อ 1 |
| `SUPABASE_SECRET_KEY` | Secret key จากข้อ 2 |
| `CRON_SECRET` | รหัสสุ่มอย่างน้อย 16 ตัว (สร้างด้วยคำสั่งข้างล่าง) |

สร้างรหัสสุ่มใน PowerShell:

```powershell
-join ((48..57) + (97..122) | Get-Random -Count 32 | ForEach-Object { [char]$_ })
```

ใส่ครบแล้ว ไปที่ Deployments → deploy ล่าสุด → Redeploy (key ใหม่มีผลกับ deploy รอบถัดไปเท่านั้น)

## 4. ต่อบอทเข้ากับเว็บ (Webhook)

LINE Developers → channel → แท็บ Messaging API → Webhook settings

1. Webhook URL: `https://fahprong.vercel.app/api/line-webhook` → Update
2. กด Verify → ต้องขึ้น Success
3. เปิด Use webhook

## 5. ตรวจการ์ด + ติดตั้งเมนู (ทำในเครื่อง)

1. สร้างไฟล์ `.env.local` ในโฟลเดอร์โปรเจกต์ (ไฟล์นี้ไม่ขึ้น Git) ใส่บรรทัดเดียว:

   ```
   LINE_CHANNEL_ACCESS_TOKEN=ค่าจากข้อ 1
   ```

2. ให้ LINE ตรวจการ์ดทุกแบบ (ไม่ได้ส่งหาใคร ไม่นับโควตา) → ต้องขึ้น "ผ่านทุกชุด"

   ```powershell
   node --env-file=.env.local scripts/line/check-messages.mjs
   ```

3. ติดตั้งเมนูปุ่มใหญ่ใต้แชท

   ```powershell
   node --env-file=.env.local scripts/line/setup-richmenu.mjs
   ```

## 6. ทดสอบ

1. LINE Developers → แท็บ Messaging API → สแกน QR code เพื่อแอดบอท
2. กด "ส่งตำแหน่งแปลง" → เลือกตำแหน่ง → บอทต้องตอบ "บันทึกตำแหน่งแปลงแล้ว" + การ์ด "วันนี้ควรทำอะไรดี"
3. กดปุ่มเมนูทั้ง 4 ปุ่ม
4. ทดสอบแจ้งเตือน: Vercel → โปรเจกต์ → Schedules → `line-daily-alert` → Run (จะส่งจริงเฉพาะถ้าพรุ่งนี้ฝนแดงหรือฝุ่นระดับ 4 ขึ้นไป) ดูผลที่ Logs

---

## ไฟล์ที่เกี่ยวข้อง

- `api/line-webhook.js` — รับข้อความจาก LINE
- `api/line-daily-alert.js` — แจ้งเตือนตอนเย็น (ตั้งเวลาใน `vercel.json`)
- `server/line/` — ตัวบอท: หน้าตาการ์ด, ข้อมูลอากาศ, ฐานข้อมูลผู้ใช้
- `scripts/line/` — สร้างรูปเมนู (`make-richmenu-image.mjs`), ติดตั้งเมนู, ตรวจการ์ด
- `src/data/cropRules.js` — ข้อมูลพืชที่เว็บกับบอทใช้ร่วมกัน
- ฐานข้อมูล: Supabase โปรเจกต์ `fahprong` ตาราง `line_users`
