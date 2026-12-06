import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// ตอน npm run dev ให้ /api/hotspots กับ /api/wind ทำงานในเครื่องด้วย (บน Vercel ใช้ไฟล์ในโฟลเดอร์ api/ ตามปกติ)
// ไม่ถูกรวมเข้าเว็บที่ build — ใช้ตอน dev เท่านั้น
function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const name = /^\/api\/(hotspots|wind)(\?|$)/.exec(req.url ?? '')?.[1]
        if (!name) return next()
        try {
          const { GET } = await server.ssrLoadModule(`/api/${name}.js`)
          const response = await GET(new Request(`http://localhost${req.url}`))
          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
})
