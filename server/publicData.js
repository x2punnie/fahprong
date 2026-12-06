// ตอบหน้าเว็บด้วยข้อมูลสาธารณะเท่านั้น — key ของแหล่งข้อมูลอยู่ฝั่งเซิร์ฟเวอร์ ไม่ใส่ในคำตอบหรือ log
// เว็บบน GitHub Pages อยู่คนละโดเมน จึงอนุญาตเฉพาะโดเมนนั้น (เว็บบน Vercel เรียกโดเมนเดียวกัน ไม่ต้องขอ)
const PAGES_ORIGIN = 'https://x2punnie.github.io'

/** cacheSeconds: ให้ CDN ของ Vercel เก็บผลไว้ — คนเปิดพร้อมกันกี่คนก็ยิงไปต้นทางแค่รอบละครั้ง */
export function dataResponse(body, cacheSeconds) {
  return Response.json(body, {
    headers: {
      'Access-Control-Allow-Origin': PAGES_ORIGIN,
      'Cache-Control': `public, max-age=0, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds}`,
    },
  })
}

export function errorResponse(message) {
  return Response.json(
    { error: message },
    { status: 502, headers: { 'Access-Control-Allow-Origin': PAGES_ORIGIN, 'Cache-Control': 'no-store' } },
  )
}
