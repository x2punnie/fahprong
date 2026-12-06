import { Check, ChevronDown, Lightbulb } from 'lucide-react'
import { useState } from 'react'
import ChoiceGroup from '../components/ChoiceGroup.jsx'
import { CROPS, findCrop } from '../data/crops.js'
import { CROP_TIPS, METHOD_ORDER_BY_CROP, NO_BURN_METHODS } from '../data/noBurnMethods.js'

const CROP_OPTIONS = CROPS.map((crop) => ({ id: crop.id, label: crop.name, Icon: crop.Icon }))

/**
 * จัดการเศษวัสดุโดยไม่เผา — แนะนำวิธีตามชนิดพืช
 * คอมจอกว้าง: เลือกพืช + เคล็ดลับทางซ้าย รายการวิธีทางขวา
 */
export default function NoBurnPage({ cropId, onCropChange }) {
  const crop = findCrop(cropId)
  const methods = METHOD_ORDER_BY_CROP[crop.id].map((id) => NO_BURN_METHODS[id])
  const tip = CROP_TIPS[crop.id]

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight lg:text-3xl">จัดการเศษพืชโดยไม่เผา</h2>
        <p className="mt-3 rounded-2xl bg-brand-dark px-4 py-3 text-lg font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]">
          ไม่เผา = ไม่เพิ่มฝุ่น PM2.5 ดีต่อสุขภาพของคนในบ้านและชุมชน
        </p>
      </div>

      <div className="space-y-5 xl:grid xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:items-start xl:gap-8 xl:space-y-0">
        <div className="space-y-5">
          <ChoiceGroup legend="เลือกชนิดพืช" options={CROP_OPTIONS} value={crop.id} onChange={onCropChange} />

          <section key={crop.id} className="glass-card page-enter rounded-2xl border-good-line bg-good-soft p-4">
            <h3 className="flex items-center gap-2 text-lg font-bold text-good-ink">
              <Lightbulb aria-hidden="true" className="size-6 shrink-0" />
              เคล็ดลับสำหรับ{crop.name}
            </h3>
            <p className="mt-1.5 text-lg text-ink">{tip.text}</p>
            <Sources sources={tip.sources} />
          </section>
        </div>

        {/* key = ชนิดพืช: เปลี่ยนพืชแล้วให้การ์ดเริ่มใหม่ (เปิดวิธีแรกไว้) */}
        <ol key={crop.id} className="page-enter space-y-3">
          {methods.map((method, index) => (
            <MethodCard key={method.id} method={method} recommended={index === 0} defaultOpen={index === 0} />
          ))}
        </ol>
      </div>
    </div>
  )
}

/** วิธีจัดการ 1 วิธี — เห็นชื่อและสรุปเสมอ ข้อดีและขั้นตอนอยู่ในส่วนกางออก (วิธีที่แนะนำเปิดไว้ก่อน) */
function MethodCard({ method, recommended, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen)
  const { Icon } = method
  const detailsId = `details-${method.id}`

  return (
    <li className={`glass-card rounded-[1.5rem] p-4 lg:p-5 ${recommended ? 'border-accent' : ''}`}>
      {recommended && (
        <p className="mb-2 inline-block rounded-full bg-accent px-2.5 py-0.5 text-sm font-bold text-on-accent">
          แนะนำอันดับแรก
        </p>
      )}
      <h3 className="flex items-center gap-2.5 text-xl font-semibold text-ink">
        <Icon aria-hidden="true" className="size-7 shrink-0 text-accent" />
        {method.title}
      </h3>
      <p className="mt-1 text-lg text-ink">{method.summary}</p>

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={detailsId}
        className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-surface-2 text-base font-bold text-ink hover:bg-line"
      >
        {open ? 'ซ่อนข้อดีและวิธีทำ' : 'ดูข้อดีและวิธีทำ'}
        <ChevronDown
          aria-hidden="true"
          className={`size-5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* กางออก/หุบลงแบบนุ่ม — ตอนหุบใช้ inert ให้คีย์บอร์ดและโปรแกรมอ่านหน้าจอข้ามไป */}
      <div className="expander" data-open={open}>
        <div inert={!open}>
          <div id={detailsId} className="pt-3">
            <p className="text-lg font-bold">ข้อดี</p>
            <ul className="mt-1 space-y-1 text-lg text-ink">
              {method.benefits.map((benefit) => (
                <li key={benefit} className="flex gap-2">
                  <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-accent" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>

            <p className="mt-3 text-lg font-bold">วิธีทำ</p>
            <ol className="mt-1.5 space-y-2">
              {method.steps.map((step, i) => (
                <li key={step} className="flex gap-2.5 text-lg text-ink">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold text-on-accent">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
            <Sources sources={method.sources} />
          </div>
        </div>
      </div>
    </li>
  )
}

/** ที่มาของคำแนะนำ — ลิงก์ไปเอกสารต้นฉบับของหน่วยงาน */
function Sources({ sources }) {
  return (
    <p className="mt-3 text-base text-muted">
      ที่มา:{' '}
      {sources.map((source, i) => (
        <span key={source.url}>
          {i > 0 && ' · '}
          <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-ink">
            {source.name}
          </a>
        </span>
      ))}
    </p>
  )
}
