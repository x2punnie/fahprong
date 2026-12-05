import { CircleCheck } from 'lucide-react'

/**
 * กลุ่มปุ่มเลือก 1 ตัวเลือก ใช้กับชนิดพืชและความพร้อมของผลผลิต
 * columns=4 : 4 ปุ่มเรียงแถวเดียว (ไอคอนอยู่บนชื่อ เครื่องหมายถูกที่มุมขวาบน ไม่ทับตัวหนังสือ)
 * columns=1 : ปุ่มเต็มความกว้าง วางเรียงแนวนอน
 */
export default function ChoiceGroup({ legend, options, value, onChange, columns = 4 }) {
  const isGrid = columns === 4

  return (
    <fieldset>
      <legend className="mb-2 text-lg font-bold text-ink">{legend}</legend>
      <div className={isGrid ? 'grid grid-cols-4 gap-2' : 'grid gap-2'}>
        {options.map((option) => {
          const selected = option.id === value
          const OptionIcon = option.Icon
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.id)}
              className={`relative flex min-h-12 rounded-2xl font-semibold ${
                isGrid
                  ? 'flex-col items-center justify-center gap-1 px-1 py-2.5 text-center text-base'
                  : 'items-center gap-3 px-3.5 py-2.5 text-left text-lg'
              } ${selected ? 'border border-accent bg-accent text-on-accent' : 'glass-card text-ink hover:border-accent'}`}
            >
              {OptionIcon && (
                <OptionIcon
                  aria-hidden="true"
                  className={`size-7 shrink-0 ${selected ? 'text-on-accent' : 'text-accent'}`}
                />
              )}
              <span className={isGrid ? 'block leading-tight' : 'min-w-0 flex-1'}>
                <span className="block">{option.label}</span>
                {option.hint && (
                  <span className={`block text-base font-normal ${selected ? 'text-on-accent/85' : 'text-muted'}`}>
                    {option.hint}
                  </span>
                )}
              </span>
              {selected && (
                <CircleCheck
                  aria-hidden="true"
                  className={`pop-in ${isGrid ? 'absolute top-1.5 right-1.5 size-4' : 'size-6 shrink-0'}`}
                />
              )}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
