import { ChevronDown, LoaderCircle, LocateFixed, MapPin, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AREAS, districtLabel, provinceLabel } from '../data/thaiAreas.js'
import { CONTENT_WIDTH } from './layout.js'

const GPS_MESSAGES = {
  locating: 'กำลังหาตำแหน่งของคุณ...',
  denied: 'ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง กรุณาเลือกจังหวัดและอำเภอแทน',
  unavailable: 'หาตำแหน่งปัจจุบันไม่ได้ กรุณาเลือกจังหวัดและอำเภอแทน',
  unsupported: 'เครื่องนี้ใช้ตำแหน่งปัจจุบันไม่ได้ กรุณาเลือกจังหวัดและอำเภอแทน',
}
// ต้องเท่ากับความยาวท่าปิดใน index.css (.sheet-scrim[data-closing])
const SHEET_EXIT_MS = 220

/** แถบแสดงพื้นที่ปัจจุบัน + หน้าต่างเลือกพื้นที่ */
export default function LocationBar({ location, gpsStatus, isSearchOpen, onOpenSearch, onCloseSearch, onUseGps, onChoose }) {
  const gpsMessage = GPS_MESSAGES[gpsStatus]
  const isLocating = gpsStatus === 'locating'

  // สั่งปิดแล้วหน้าต่างยังอยู่ต่ออีกครู่ ให้ท่าเลื่อนลงเล่นจนจบ (ปิดได้หลายทาง: กากบาท / ฉากหลัง / Esc / เลือกพื้นที่แล้ว / ใช้ GPS)
  const [isSheetMounted, setSheetMounted] = useState(isSearchOpen)
  if (isSearchOpen && !isSheetMounted) setSheetMounted(true)
  useEffect(() => {
    if (isSearchOpen || !isSheetMounted) return undefined
    const timer = setTimeout(() => setSheetMounted(false), SHEET_EXIT_MS)
    return () => clearTimeout(timer)
  }, [isSearchOpen, isSheetMounted])

  return (
    <>
      <div className={`${CONTENT_WIDTH} pt-1 lg:pt-4`}>
        <div className="glass-card flex items-center gap-3 rounded-2xl py-2 pr-2 pl-3.5">
          {isLocating ? (
            <LoaderCircle aria-hidden="true" className="size-6 shrink-0 animate-spin text-accent" />
          ) : (
            <MapPin aria-hidden="true" className="size-6 shrink-0 text-accent" />
          )}
          <div className="min-w-0 flex-1" aria-live="polite">
            {location ? (
              <>
                <p className="truncate text-lg leading-snug font-bold text-ink">{location.name}</p>
                {location.detail && <p className="truncate text-sm leading-snug text-muted">{location.detail}</p>}
              </>
            ) : (
              <p className="text-lg leading-snug font-bold text-ink">
                {isLocating ? GPS_MESSAGES.locating : 'ยังไม่ได้เลือกพื้นที่'}
              </p>
            )}
            {gpsMessage && !isLocating && <p className="text-sm leading-snug text-bad-ink">{gpsMessage}</p>}
          </div>
          <button
            type="button"
            onClick={onOpenSearch}
            className="min-h-11 shrink-0 rounded-full bg-accent px-4 text-base font-bold text-on-accent hover:bg-accent-strong"
          >
            {location ? 'เปลี่ยน' : 'เลือกพื้นที่'}
          </button>
        </div>
      </div>

      {isSheetMounted && (
        <AreaPickerSheet
          location={location}
          closing={!isSearchOpen}
          onClose={onCloseSearch}
          onUseGps={onUseGps}
          onChoose={onChoose}
        />
      )}
    </>
  )
}

/** หน้าต่างเลือกพื้นที่: ใช้ GPS หรือเลือกจังหวัด → อำเภอ/เขต (มือถือเป็นแผ่นเลื่อนขึ้นจากด้านล่าง คอมอยู่กลางจอ) */
function AreaPickerSheet({ location, closing, onClose, onUseGps, onChoose }) {
  // เปิดซ้ำ → แสดงจังหวัด/อำเภอที่เลือกไว้เดิม
  const [provinceCode, setProvinceCode] = useState(location?.provinceCode ?? '')
  const [districtName, setDistrictName] = useState(location?.districtName ?? '')
  const closeButtonRef = useRef(null)

  const province = AREAS.find((item) => item.code === provinceCode)
  const district = province?.districts.find((item) => item.name === districtName)

  useEffect(() => {
    closeButtonRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [onClose])

  function handleSubmit(event) {
    event.preventDefault()
    if (!province || !district) return
    onChoose({
      name: districtLabel(province, district.name),
      detail: provinceLabel(province),
      latitude: district.lat,
      longitude: district.lon,
      provinceCode: province.code,
      districtName: district.name,
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="area-sheet-title"
      data-closing={closing}
      inert={closing}
      className="sheet-scrim fixed inset-0 z-50 flex items-end justify-center bg-black/45 md:items-center md:p-8"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="glass sheet-panel w-full max-w-lg rounded-t-[2rem] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:rounded-[2rem]">
        <div className="flex items-center justify-between gap-3">
          <h2 id="area-sheet-title" className="text-xl font-bold">
            เลือกพื้นที่
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            className="flex size-11 items-center justify-center rounded-full bg-surface-2 hover:bg-line"
          >
            <X aria-hidden="true" className="size-6" />
          </button>
        </div>

        <button
          type="button"
          onClick={onUseGps}
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full border border-accent px-4 text-lg font-bold text-accent-strong hover:bg-good-soft"
        >
          <LocateFixed aria-hidden="true" className="size-6" />
          ใช้ตำแหน่งปัจจุบันของฉัน
        </button>

        <p className="my-4 flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
          หรือเลือกเอง
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <AreaSelect
            id="province-select"
            label="จังหวัด"
            value={provinceCode}
            onChange={(code) => {
              setProvinceCode(code)
              setDistrictName('')
            }}
            placeholder="เลือกจังหวัด"
            options={AREAS.map((item) => ({ value: item.code, label: item.name }))}
          />
          <AreaSelect
            id="district-select"
            label={province?.code === '10' ? 'เขต' : 'อำเภอ'}
            value={districtName}
            onChange={setDistrictName}
            placeholder={province ? 'เลือกอำเภอ' : 'เลือกจังหวัดก่อน'}
            disabled={!province}
            options={(province?.districts ?? []).map((item) => ({ value: item.name, label: item.name }))}
          />
          <button
            type="submit"
            disabled={!district}
            className="mt-2 flex min-h-12 w-full items-center justify-center rounded-full bg-accent px-4 text-lg font-bold text-on-accent hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
          >
            ดูข้อมูลพื้นที่นี้
          </button>
        </form>
      </div>
    </div>
  )
}

/** ดรอปดาวน์ของเครื่อง (บนมือถือจะเปิดตัวเลือกแบบเต็มจอของระบบ เลื่อนหาง่าย) */
function AreaSelect({ id, label, value, onChange, placeholder, options, disabled = false }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-base font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          className="min-h-12 w-full cursor-pointer appearance-none rounded-2xl border border-line-strong bg-surface py-2 pr-11 pl-4 text-lg text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted"
        />
      </div>
    </div>
  )
}
