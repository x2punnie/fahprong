import { NAV_ITEMS } from './navItems.js'

/** เมนูด้านล่างแบบแคปซูลกระจกลอย — มือถือ/แท็บเล็ต (บนคอมใช้เมนูด้านบนแทน) */
export default function BottomNav({ current, onNavigate }) {
  const activeIndex = NAV_ITEMS.findIndex((item) => item.id === current)

  return (
    <nav
      aria-label="เมนูหลัก"
      className="glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-lg rounded-[1.75rem] p-1.5 lg:hidden"
    >
      {/* แถบสีของเมนูที่เลือก (กว้าง 1 ใน 5) เลื่อนไปหาเมนูใหม่ — อยู่ใต้ปุ่ม (-z) แต่เหนือพื้นกระจก */}
      <span
        aria-hidden="true"
        className="nav-pill absolute inset-y-1.5 left-1.5 -z-10 w-[calc((100%-0.75rem)/5)] rounded-[1.375rem] bg-accent"
        style={{ transform: `translateX(${activeIndex * 100}%)` }}
      />
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map(({ id, shortLabel, Icon }) => {
          const active = id === current
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`nav-item flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-[1.375rem] px-0.5 text-sm leading-tight whitespace-nowrap ${
                  active ? 'font-bold text-on-accent' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className={`size-6 ${active ? 'nav-icon-pop' : ''}`}
                  strokeWidth={active ? 2.4 : 2}
                />
                <span>{shortLabel}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
