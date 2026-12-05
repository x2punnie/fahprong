// แปลงรหัสสภาพอากาศ WMO (weather_code จาก Open-Meteo) เป็นข้อความไทย + ไอคอน
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
} from 'lucide-react'

export function describeWeather(code) {
  if (code === 0) return { text: 'ท้องฟ้าแจ่มใส', Icon: Sun }
  if (code === 1 || code === 2) return { text: 'มีเมฆบางส่วน', Icon: CloudSun }
  if (code === 3) return { text: 'เมฆมาก', Icon: Cloud }
  if (code === 45 || code === 48) return { text: 'มีหมอก', Icon: CloudFog }
  if (code >= 51 && code <= 57) return { text: 'ฝนปรอย', Icon: CloudDrizzle }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { text: 'ฝนตก', Icon: CloudRain }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { text: 'หิมะ', Icon: CloudSnow }
  if (code >= 95 && code <= 99) return { text: 'ฝนฟ้าคะนอง', Icon: CloudLightning }
  return { text: 'ไม่มีข้อมูลท้องฟ้า', Icon: Cloud }
}
