import { useCallback, useState } from 'react'
import { flushSync } from 'react-dom'

const STORAGE_KEY = 'fahprong-theme'
const THEME_COLORS = { light: '#faf8f2', dark: '#0a1411' }

function readTheme() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

/**
 * โหมดมืด/สว่าง
 * ค่าเริ่มต้นตั้งไว้แล้วใน index.html (ตามที่ผู้ใช้เคยเลือก หรือตามการตั้งค่าของเครื่อง)
 * ที่นี่แค่สลับ จำไว้ในเครื่อง และให้สีใหม่ขยายเป็นวงกลมออกจากสวิตช์ที่กด (ถ้าเบราว์เซอร์รองรับ ไม่รองรับก็สลับทันที)
 */
export function useTheme() {
  const [theme, setTheme] = useState(readTheme)

  const toggleTheme = useCallback((event) => {
    const next = readTheme() === 'dark' ? 'light' : 'dark'

    const apply = () => {
      document.documentElement.classList.toggle('dark', next === 'dark')
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[next])
      flushSync(() => setTheme(next))
    }

    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // โหมดส่วนตัวบางเบราว์เซอร์บันทึกไม่ได้ — สลับได้ตามปกติ แค่ไม่จำ
    }

    if (!document.startViewTransition) {
      apply()
      return
    }
    // จุดศูนย์กลางวงกลม = กลางสวิตช์ (กดด้วยคีย์บอร์ดก็ได้ตำแหน่งเดียวกัน) รัศมีพอคลุมถึงมุมจอที่ไกลที่สุด
    const rect = event?.currentTarget?.getBoundingClientRect()
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2
    const y = rect ? rect.top + rect.height / 2 : 0
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
    const rootStyle = document.documentElement.style
    rootStyle.setProperty('--reveal-x', `${x}px`)
    rootStyle.setProperty('--reveal-y', `${y}px`)
    rootStyle.setProperty('--reveal-r', `${Math.ceil(radius)}px`)
    document.startViewTransition(apply)
  }, [])

  return { theme, toggleTheme }
}
