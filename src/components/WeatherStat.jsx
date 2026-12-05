/** สภาพอากาศ 1 ช่อง (วางเป็นตาราง 2×2): ไอคอน + ชื่อด้านบน ตัวเลขใหญ่ด้านล่าง */
export default function WeatherStat({ icon: Icon, label, value, unit, sub }) {
  return (
    <div className="rounded-2xl bg-surface p-3">
      <p className="flex items-center gap-1.5 text-base font-semibold text-muted">
        <Icon aria-hidden="true" className="size-5 shrink-0 text-accent" />
        {label}
      </p>
      <p className="mt-1 text-2xl leading-tight font-semibold tracking-tight text-ink tabular-nums">
        {value}
        {unit && <span className="ml-0.5 text-base font-medium text-muted">{unit}</span>}
      </p>
      {sub && <p className="mt-0.5 text-base leading-snug text-muted">{sub}</p>}
    </div>
  )
}
