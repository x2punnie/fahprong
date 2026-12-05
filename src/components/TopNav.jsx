import { useLayoutEffect, useRef, useState } from 'react'
import BrandMark from './BrandMark.jsx'
import { CONTENT_WIDTH } from './layout.js'
import { NAV_ITEMS } from './navItems.js'
import ThemeToggle from './ThemeToggle.jsx'

/** แถบด้านบนบนจอคอม (กว้างตั้งแต่ 1024px): โลโก้ / เมนูทรงแคปซูล / สวิตช์โหมดมืด */
export default function TopNav({ current, onNavigate, theme, onToggleTheme }) {
  const listRef = useRef(null)
  const [pill, setPill] = useState(null)

  // วัดตำแหน่งปุ่มที่เลือก ให้แถบสีเลื่อนไปวางใต้ปุ่มนั้น (วัดใหม่เมื่อฟอนต์โหลดเสร็จหรือขนาดจอเปลี่ยน)
  useLayoutEffect(() => {
    const list = listRef.current
    const measure = () => {
      const button = list.querySelector('[aria-current="page"]')
      if (button) setPill({ x: button.offsetLeft, width: button.offsetWidth })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    return () => observer.disconnect()
  }, [current])

  return (
    <header className="sticky top-0 z-40 hidden border-b border-line bg-page/60 backdrop-blur-2xl backdrop-saturate-150 lg:block">
      <div className={`${CONTENT_WIDTH} flex items-center justify-between gap-4 py-2.5 xl:gap-6`}>
        <BrandMark as="h1" sloganClassName="hidden 2xl:block" />

        <nav aria-label="เมนูหลัก" className="glass isolate rounded-full p-1">
          {pill && (
            <span
              aria-hidden="true"
              className="nav-pill absolute inset-y-1 left-0 -z-10 rounded-full bg-accent"
              style={{ width: pill.width, transform: `translateX(${pill.x}px)` }}
            />
          )}
          <ul ref={listRef} className="flex items-center gap-1">
            {NAV_ITEMS.map(({ id, shortLabel, Icon }) => {
              const active = id === current
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(id)}
                    aria-current={active ? 'page' : undefined}
                    className={`nav-item flex min-h-11 items-center gap-2 rounded-full px-3.5 text-base whitespace-nowrap xl:px-4 ${
                      active ? 'font-bold text-on-accent' : 'font-medium text-ink hover:bg-surface-2'
                    }`}
                  >
                    <Icon
                      aria-hidden="true"
                      className={`size-5 shrink-0 ${active ? 'nav-icon-pop' : ''}`}
                      strokeWidth={active ? 2.5 : 2}
                    />
                    {shortLabel}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <ThemeToggle theme={theme} onToggle={onToggleTheme} labelClassName="sr-only xl:not-sr-only" />
      </div>
    </header>
  )
}
