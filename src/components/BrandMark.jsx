import { Sunrise } from 'lucide-react'

/** โลโก้ + ชื่อแอป + สโลแกน */
export default function BrandMark({ as: Heading = 'p', sloganClassName = '' }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 lg:shrink-0">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-[0.875rem] bg-accent text-on-accent shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]"
      >
        <Sunrise className="size-5.5" strokeWidth={2.25} />
      </span>
      <div className="min-w-0">
        <Heading className="text-xl leading-tight font-bold whitespace-nowrap text-ink">ฟ้าโปร่ง</Heading>
        <p className={`text-sm leading-snug whitespace-nowrap text-muted ${sloganClassName}`}>วางแผนดี เก็บเกี่ยวทัน ลดการเผา</p>
      </div>
    </div>
  )
}
