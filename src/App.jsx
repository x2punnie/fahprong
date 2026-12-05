import { ListFilter, LoaderCircle, MapPin } from 'lucide-react'
import { useCallback, useState } from 'react'
import BottomNav from './components/BottomNav.jsx'
import BrandMark from './components/BrandMark.jsx'
import { CONTENT_WIDTH } from './components/layout.js'
import LocationBar from './components/LocationBar.jsx'
import OfflineBanner from './components/OfflineBanner.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import TopNav from './components/TopNav.jsx'
import { useForecast } from './hooks/useForecast.js'
import { useLocation } from './hooks/useLocation.js'
import { usePageNavigation } from './hooks/usePageNavigation.js'
import { useTheme } from './hooks/useTheme.js'
import AirQualityPage from './pages/AirQualityPage.jsx'
import CalendarPage from './pages/CalendarPage.jsx'
import HarvestPlannerPage from './pages/HarvestPlannerPage.jsx'
import HomePage from './pages/HomePage.jsx'
import NoBurnPage from './pages/NoBurnPage.jsx'

function App() {
  const { page, direction, navigate, routeRef, clearDirection } = usePageNavigation()
  const [cropId, setCropId] = useState('rice')
  const [readinessId, setReadinessId] = useState('ready')
  const [isSearchOpen, setSearchOpen] = useState(false)
  const { theme, toggleTheme } = useTheme()
  const { location, gpsStatus, requestGps, chooseLocation } = useLocation()
  const forecast = useForecast(location)

  const openSearch = useCallback(() => setSearchOpen(true), [])
  const closeSearch = useCallback(() => setSearchOpen(false), [])
  const handleUseGps = useCallback(() => {
    setSearchOpen(false)
    requestGps()
  }, [requestGps])
  const handleChoose = useCallback(
    (place) => {
      setSearchOpen(false)
      chooseLocation(place)
    },
    [chooseLocation],
  )

  const needsData = page !== 'noburn'
  const dataReady = Boolean(location) && forecast.status === 'ready'

  function renderPage() {
    if (page === 'noburn') return <NoBurnPage cropId={cropId} onCropChange={setCropId} />
    if (!location) return <NeedLocation gpsStatus={gpsStatus} onOpenSearch={openSearch} />
    if (!dataReady) return <LoadingData />

    const { weather, air } = forecast
    switch (page) {
      case 'calendar':
        return <CalendarPage weather={weather} air={air} />
      case 'harvest':
        return (
          <HarvestPlannerPage
            location={location}
            weather={weather}
            cropId={cropId}
            onCropChange={setCropId}
            readinessId={readinessId}
            onReadinessChange={setReadinessId}
            onOpenSearch={openSearch}
            onNavigate={navigate}
          />
        )
      case 'air':
        return <AirQualityPage air={air} location={location} onNavigate={navigate} />
      default:
        return <HomePage weather={weather} air={air} />
    }
  }

  // เปลี่ยนหน้า (เลื่อนเข้าตามทิศของเมนู) หรือข้อมูลพร้อมแล้ว (ค่อยๆ ปรากฏ) → เนื้อหาเล่นท่าเข้าใหม่
  const contentKey = `${page}-${needsData ? forecast.status : 'static'}-${location?.latitude ?? 'none'}`

  return (
    <div className="min-h-dvh pb-24 lg:pb-0">
      <div aria-hidden="true" className="page-glow" />

      <TopNav current={page} onNavigate={navigate} theme={theme} onToggleTheme={toggleTheme} />

      {/* หัวแอปบนมือถือ/แท็บเล็ต (บนคอมใช้แถบด้านบนแทน) */}
      <header className="lg:hidden">
        <div className={`${CONTENT_WIDTH} flex items-center justify-between gap-3 pt-3 pb-2`}>
          <BrandMark as="h1" sloganClassName="hidden min-[400px]:block" />
          <ThemeToggle theme={theme} onToggle={toggleTheme} labelClassName="sr-only sm:not-sr-only" />
        </div>
      </header>

      <LocationBar
        location={location}
        gpsStatus={gpsStatus}
        isSearchOpen={isSearchOpen}
        onOpenSearch={openSearch}
        onCloseSearch={closeSearch}
        onUseGps={handleUseGps}
        onChoose={handleChoose}
      />

      <main className={`${CONTENT_WIDTH} py-4 lg:py-7`}>
        {needsData && dataReady && <OfflineBanner usingMock={forecast.usingMock} onRetry={forecast.reload} />}
        <div
          key={contentKey}
          ref={routeRef}
          data-direction={direction ?? undefined}
          className="route-enter"
          onAnimationEnd={(event) => event.target === event.currentTarget && clearDirection()}
        >
          {renderPage()}
        </div>
        <footer className="mt-10 border-t border-line pt-3 text-sm text-muted">
          <p>ข้อมูลอากาศและค่าฝุ่นจาก Open-Meteo</p>
          <p>ขอบเขตจังหวัดและอำเภอ: กรมการปกครอง ผ่าน OpenGISData-Thailand (CC BY 4.0)</p>
        </footer>
      </main>

      <BottomNav current={page} onNavigate={navigate} />
    </div>
  )
}

function NeedLocation({ gpsStatus, onOpenSearch }) {
  const isLocating = gpsStatus === 'locating' || gpsStatus === 'idle'

  return (
    <div className="glass-card mx-auto max-w-xl rounded-[1.75rem] p-6 text-center lg:p-8">
      {isLocating ? (
        <LoaderCircle aria-hidden="true" className="mx-auto size-10 animate-spin text-accent" />
      ) : (
        <MapPin aria-hidden="true" className="mx-auto size-10 text-accent" />
      )}
      <p className="mt-3 text-xl font-bold" role="status">
        {isLocating ? 'กำลังหาตำแหน่งของคุณ...' : 'เลือกพื้นที่ของคุณก่อน'}
      </p>
      <p className="mt-2 text-lg text-muted">
        {isLocating
          ? 'ถ้ามีหน้าต่างถามเรื่องตำแหน่ง ให้กด "อนุญาต"'
          : 'เพื่อดูสภาพอากาศ ค่าฝุ่น และคำแนะนำของพื้นที่คุณ'}
      </p>
      <button
        type="button"
        onClick={onOpenSearch}
        className="mt-5 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-accent px-4 text-lg font-bold text-on-accent hover:bg-accent-strong"
      >
        <ListFilter aria-hidden="true" className="size-6" />
        {isLocating ? 'เลือกจังหวัดและอำเภอเองแทน' : 'เลือกจังหวัดและอำเภอ'}
      </button>
    </div>
  )
}

function LoadingData() {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-14 text-lg text-muted">
      <LoaderCircle aria-hidden="true" className="size-10 animate-spin text-accent" />
      กำลังโหลดข้อมูลอากาศ...
    </div>
  )
}

export default App
