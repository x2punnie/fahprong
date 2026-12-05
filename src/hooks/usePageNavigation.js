import { useCallback, useEffect, useRef, useState } from 'react'
import { NAV_ITEMS } from '../components/navItems.js'

const PAGE_IDS = NAV_ITEMS.map((item) => item.id)
const EXIT_MS = 140

function pageFromUrl() {
  const id = window.location.hash.slice(1)
  return PAGE_IDS.includes(id) ? id : 'home'
}

/**
 * หน้าปัจจุบันเก็บไว้ใน URL (#calendar ฯลฯ) → ปุ่มย้อนกลับของมือถือ/เบราว์เซอร์กลับไปหน้าก่อนในแอป และรีเฟรชแล้วอยู่หน้าเดิม
 * เปลี่ยนหน้า: หน้าเก่าจางออกสั้นๆ → หน้าใหม่เลื่อนเข้าตามทิศของเมนู (CSS .route-enter) → โฟกัสไปที่หัวข้อของหน้าใหม่
 */
export function usePageNavigation() {
  const [route, setRoute] = useState(() => ({ page: pageFromUrl(), direction: null }))
  const routeRef = useRef(null)
  // หน้าที่กำลังจะไป (อัปเดตทันทีที่กด ก่อนท่าจางออกจบ) — กดรัวหลายเมนูแล้วยังไปถูกหน้า
  const targetPage = useRef(route.page)
  const ticket = useRef(0)
  const focusedPage = useRef(route.page)

  const show = useCallback((next) => {
    const previous = targetPage.current
    if (next === previous) return
    targetPage.current = next
    const myTicket = ++ticket.current
    const direction = PAGE_IDS.indexOf(next) > PAGE_IDS.indexOf(previous) ? 'forward' : 'back'

    const swap = () => {
      if (myTicket !== ticket.current) return
      setRoute({ page: next, direction })
      window.scrollTo(0, 0)
    }

    const element = routeRef.current
    if (!element?.animate) {
      swap()
      return
    }
    element
      .animate(
        { opacity: 0, transform: `translateX(${direction === 'forward' ? '-1rem' : '1rem'})` },
        { duration: EXIT_MS, easing: 'cubic-bezier(0.55, 0, 1, 0.45)', fill: 'forwards' },
      )
      .finished.then(swap, swap)
  }, [])

  const navigate = useCallback(
    (next) => {
      if (next === targetPage.current) return
      const url = next === 'home' ? window.location.pathname + window.location.search : `#${next}`
      window.history.pushState(null, '', url)
      show(next)
    },
    [show],
  )

  useEffect(() => {
    // เลื่อนขึ้นบนสุดเองทุกครั้ง ไม่ให้เบราว์เซอร์กระโดดไปตำแหน่งเดิมระหว่างท่าเปลี่ยนหน้า
    window.history.scrollRestoration = 'manual'
    const handlePopState = () => show(pageFromUrl())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [show])

  // ผู้ใช้โปรแกรมอ่านหน้าจอ/คีย์บอร์ด: หลังเปลี่ยนหน้า ย้ายโฟกัสไปที่หัวข้อของหน้าใหม่ (ไม่ทำตอนเปิดแอปครั้งแรก)
  useEffect(() => {
    if (focusedPage.current === route.page) return
    focusedPage.current = route.page
    const wrapper = routeRef.current
    const target = wrapper?.querySelector('h2') ?? wrapper
    target?.setAttribute('tabindex', '-1')
    target?.focus({ preventScroll: true })
  }, [route.page])

  // ทิศใช้กับการเข้าหน้าครั้งนั้นครั้งเดียว — ข้อมูลโหลดเสร็จทีหลังให้แค่ค่อยๆ ปรากฏ ไม่เลื่อนข้าง
  const clearDirection = useCallback(() => {
    setRoute((current) => (current.direction ? { ...current, direction: null } : current))
  }, [])

  return { page: route.page, direction: route.direction, navigate, routeRef, clearDirection }
}
