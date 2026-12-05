import { CloudOff, RefreshCw } from 'lucide-react'

/**
 * แจ้งเตือนเมื่อโหลดข้อมูลไม่สำเร็จ
 * - สภาพอากาศ: แสดง "ข้อมูลตัวอย่าง" แทน (บอกชัดว่าไม่ใช่ข้อมูลจริง)
 * - ค่าฝุ่น: ไม่แสดงตัวเลขเลย (ไม่ใช้ค่าตัวอย่าง เพราะคนอาจเชื่อว่าเป็นค่าจริง)
 */
export default function OfflineBanner({ weatherMock, pmMissing, onRetry }) {
  if (!weatherMock && !pmMissing) return null

  const messages = [
    weatherMock && 'เชื่อมต่อข้อมูลสภาพอากาศไม่ได้ ตอนนี้แสดงข้อมูลตัวอย่าง (ไม่ใช่ข้อมูลจริง)',
    pmMissing && 'โหลดค่าฝุ่นไม่สำเร็จ ตอนนี้ยังไม่มีค่าฝุ่นของพื้นที่นี้',
  ].filter(Boolean)

  return (
    <div
      role="status"
      className="mb-4 rounded-2xl border border-watch-line bg-watch-soft p-3.5 lg:mb-6 lg:flex lg:items-center lg:justify-between lg:gap-6"
    >
      <p className="flex gap-2 text-base font-semibold text-watch-ink">
        <CloudOff aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <span>{messages.join(' และ')}</span>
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
