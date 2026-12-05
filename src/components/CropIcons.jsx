// ไอคอนพืชที่ lucide-react ไม่มี (ข้าวโพด, อ้อย)
// วาดตามสไตล์ lucide เพื่อให้เข้าชุดกัน: กรอบ 24×24, เส้นหนา 2, ปลายเส้นมน
const SVG_PROPS = {
  xmlns: 'http://www.w3.org/2000/svg',
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

/** ฝักข้าวโพด มีเปลือกหุ้มสองข้าง */
export function CornIcon(props) {
  return (
    <svg {...SVG_PROPS} {...props}>
      <path d="M12 2.5c2.3 0 3.6 3 3.6 7.2S14.3 17 12 17s-3.6-3.1-3.6-7.3S9.7 2.5 12 2.5Z" />
      <path d="M12 3v14" />
      <path d="M8.6 7.5h6.8" />
      <path d="M8.5 11.5h7" />
      <path d="M12 21.5c-3.4 0-6.4-2.8-7.5-7.5 2.8.4 4.9 2 6 4.5" />
      <path d="M12 21.5c3.4 0 6.4-2.8 7.5-7.5-2.8.4-4.9 2-6 4.5" />
    </svg>
  )
}

/** ลำอ้อยสองลำ มีข้อปล้องและใบที่ปลาย */
export function SugarcaneIcon(props) {
  return (
    <svg {...SVG_PROPS} {...props}>
      <path d="M9 22V6" />
      <path d="M7.5 11h3" />
      <path d="M7.5 16.5h3" />
      <path d="M15.5 22V9" />
      <path d="M14 13.5h3" />
      <path d="M14 18.5h3" />
      <path d="M9 6C7.6 3.9 5.4 3 3 3.4" />
      <path d="M9 6c.8-2.4 2.8-3.8 5.5-4" />
      <path d="M15.5 9c1-2.2 3-3.4 5.5-3.4" />
      <path d="M15.5 9c-1.2-1.4-2.6-2-4.3-2" />
    </svg>
  )
}
