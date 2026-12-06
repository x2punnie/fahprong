// API หลังบ้านของเราบน Vercel (โฟลเดอร์ api/) — ดึงข้อมูลที่เบราว์เซอร์ดึงตรงไม่ได้ และเก็บ key ไว้ฝั่งเซิร์ฟเวอร์
// เว็บบน Vercel และตอน npm run dev (base = '/') เรียก /api ของตัวเอง
// เว็บบน GitHub Pages (base = '/fahprong/') เป็นเว็บนิ่ง ไม่มี /api จึงเรียกของ Vercel แทน
export const BACKEND_URL = import.meta.env.BASE_URL === '/' ? '' : 'https://fahprong.vercel.app'

export async function fetchBackend(path, { signal } = {}) {
  const response = await fetch(`${BACKEND_URL}${path}`, { signal })
  if (!response.ok) throw new Error(`${path} HTTP ${response.status}`)
  return response.json()
}
