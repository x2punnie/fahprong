import { CloudOff, RefreshCw } from 'lucide-react'

/** แจ้งเตือนเมื่อกำลังแสดง "ข้อมูลตัวอย่าง" แทนข้อมูลจริง */
export default function OfflineBanner({ usingMock, onRetry }) {
  if (!usingMock.weather && !usingMock.air) return null

  const parts = [usingMock.weather && 'สภาพอากาศ', usingMock.air && 'ค่าฝุ่น'].filter(Boolean)
  const message = `เชื่อมต่อข้อมูล${parts.join('และ')}ไม่ได้ ตอนนี้แสดงข้อมูลตัวอย่าง (ไม่ใช่ข้อมูลจริง)`

  return (
    <div
      role="status"
      className="mb-4 rounded-2xl border border-watch-line bg-watch-soft p-3.5 lg:mb-6 lg:flex lg:items-center lg:justify-between lg:gap-6"
    >
      <p className="flex gap-2 text-base font-semibold text-watch-ink">
        <CloudOff aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <span>{message}</span>
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-watch-line bg-surface px-4 text-base font-bold text-watch-ink hover:bg-surface-2 lg:mt-0"
      >
        <RefreshCw aria-hidden="true" className="size-5" />
        ลองเชื่อมต่อใหม่
      </button>
    </div>
  )
}
