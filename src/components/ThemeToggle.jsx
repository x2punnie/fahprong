import { Moon, Sun } from 'lucide-react'

/** สวิตช์โหมดมืด — มีทั้งไอคอน ข้อความ และปุ่มเลื่อน ให้เห็นชัดว่าตอนนี้เปิดหรือปิด */
export default function ThemeToggle({ theme, onToggle, labelClassName }) {
  const isDark = theme === 'dark'
  const Icon = isDark ? Moon : Sun

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={onToggle}
      className="glass-card flex min-h-11 shrink-0 items-center gap-2 rounded-full py-1.5 pr-1.5 pl-3 text-base font-semibold text-ink hover:border-line-strong"
    >
      <Icon aria-hidden="true" className="size-5 shrink-0 text-accent" />
      {/* labelClassName: ซ่อนคำบนจอแคบให้พอดี แต่โปรแกรมอ่านหน้าจอยังอ่านได้ */}
      <span className={labelClassName}>โหมดมืด</span>
      <span
        aria-hidden="true"
        className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-300 ${
          isDark ? 'bg-accent' : 'bg-line-strong/60'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform duration-[420ms] ease-(--motion-spring) ${
            isDark ? 'translate-x-4' : ''
          }`}
        />
      </span>
    </button>
  )
}
