// ใบรับรองตัวกลางที่ต้องเพิ่มให้เซิร์ฟเวอร์ เพื่อดึงค่าฝุ่นจาก Air4Thai ได้
//
// ปัญหา: เว็บ air4thai.com ใช้ใบรับรองของ Let's Encrypt (ออกโดย YR1) แต่ส่งใบตัวกลางผิดชุด (ของ Sectigo) มาด้วย
// เบราว์เซอร์และ Windows หาใบที่ถูกเองได้ แต่ Node บนเซิร์ฟเวอร์ Linux ของ Vercel หาไม่ได้
// → error "unable to verify the first certificate" (UNABLE_TO_VERIFY_LEAF_SIGNATURE) แล้วบอทต้องใช้ค่าประมาณแทนค่าวัดจริง
//
// แก้: เพิ่มใบตัวกลางที่ถูกต้องของ Let's Encrypt เข้าชุดใบรับรองที่เชื่อถือ
// ลำดับ: ใบของเว็บ ← YR1 ← Root YR (ISRG Root X1 เซ็นรับรอง) ← ISRG Root X1 (มีอยู่แล้วใน Node)
// ใบสองใบนี้เป็นใบสาธารณะ ตรวจลายเซ็นครบทุกชั้นแล้วเมื่อ 5 ธ.ค. 2026
// Node ยังต้องต่อสายให้ถึง ISRG Root X1 เองทุกครั้ง ใบสองใบนี้จึงไม่ได้ทำให้เชื่อเว็บอื่นมั่วๆ
//
// ถ้าวันหนึ่ง Air4Thai ต่ออายุใบแล้ว Let's Encrypt ใช้ใบตัวกลางตัวอื่น (เช่น YR2) → learnMissingIssuer() ข้างล่าง
// จะหาใบที่ขาดเองจากลิงก์ "CA Issuers" ในใบรับรองของเว็บ ตรวจลายเซ็นแล้วค่อยเพิ่ม
// ถ้าหาไม่ได้ บอทยังทำงานต่อได้ (ใช้ค่าประมาณ) และใน log จะขึ้น "ดึงค่าฝุ่น (Air4Thai) ไม่สำเร็จ"
import { X509Certificate } from 'node:crypto'
import tls from 'node:tls'

// Let's Encrypt YR1 — หมดอายุ 2 ก.ย. 2028
// SHA-256 13:94:96:34:D9:9C:D6:FD:6A:A8:0B:C0:34:FE:FA:CC:EB:19:69:FE:EF:98:65:86:71:3E:CD:BB:05:75:8D:3F
const LETS_ENCRYPT_YR1 = `-----BEGIN CERTIFICATE-----
MIIE2zCCAsOgAwIBAgIRAKICU/FfJpHAXcHOE7m8yk4wDQYJKoZIhvcNAQELBQAw
LjELMAkGA1UEBhMCVVMxDTALBgNVBAoTBElTUkcxEDAOBgNVBAMTB1Jvb3QgWVIw
HhcNMjUwOTAzMDAwMDAwWhcNMjgwOTAyMjM1OTU5WjAzMQswCQYDVQQGEwJVUzEW
MBQGA1UEChMNTGV0J3MgRW5jcnlwdDEMMAoGA1UEAxMDWVIxMIIBIjANBgkqhkiG
9w0BAQEFAAOCAQ8AMIIBCgKCAQEAoVi8X2xCYgMXvJxNPKp/oF13UMgmPABB07VC
LNDtoXmt9luEZNJSBV10VyT1Pz6LD8Zq1d2gc43WNl1AdRrj4sEnazbOiz0nPpmG
Bp2hui49oZtDIY6wdKeZAi5BbNU20CH6RSBBMLSQ9cXrH8dxdv4PAJ45ssGML68U
SE3BsjC2a6cAN9L5CgXVIQi5tfNiTPoFZZ3S0OlXqLmmtdV95udWAb5b6e/F49Di
CsH0Y00Ag72BVIb1hzynmKe+X0mERBTtsb3BwmpV9ipeBjMLoR/D9cHxHQCWoi5l
TmXwY015J5rGelz1nZjJuxc2kioaX29XJBnhMkP531rSdG5uMwIDAQABo4HuMIHr
MA4GA1UdDwEB/wQEAwIBhjATBgNVHSUEDDAKBggrBgEFBQcDATASBgNVHRMBAf8E
CDAGAQH/AgEAMB0GA1UdDgQWBBQfLzW+RhSCzUCxrnksVXj699Ro+zAfBgNVHSME
GDAWgBTe51tg0CJtQCh9Pw0B/qS1UrRRlDAyBggrBgEFBQcBAQQmMCQwIgYIKwYB
BQUHMAKGFmh0dHA6Ly95ci5pLmxlbmNyLm9yZy8wEwYDVR0gBAwwCjAIBgZngQwB
AgEwJwYDVR0fBCAwHjAcoBqgGIYWaHR0cDovL3lyLmMubGVuY3Iub3JnLzANBgkq
hkiG9w0BAQsFAAOCAgEA0+zvMq3kHig1ddTmmm+RibTr9/RpX7k4buanMMRqbV/y
IvP82zAHN3mvaw+cASuVsdpd0ikjhr4hnhJQLQOzOp2ccKrsdGOAgo0vddeISFAq
EWEV4lmUM3vFF796up+bSgmJ1u6RupDCMxDgF8M3eLvGuj6L0lu3zkQ0KuQLnKxL
tB0oQqn1Idg5CuuGpMvQzk29Pa3D/qHurc0EIM9SxukQuJqq63lxsYyRQFU8yMBO
hq1w5LbfaWNRrz1uklOfI/pYkAb2E2MTZrAMQkBIE2S8Jt1F8gRc96o/xOsrgvSk
a84AisX6xq1lz1Z7jGvrnXc4TMcjxZTjiTaihcYI1JIXZiLtEMSCa5l3cu8YWd6z
dLRQlqRdclVjuQfNHawRJ6GWlkK0QJosivTKwdBw3KxEtzGo8yMHERbsy57gP1UX
HOMcmZYQC0gtyR3SxfenIM/MxC3Ia2Ypab/kQ/CTnlIn2KQ5JUC6NYrGCbhFN9bp
5lKJStEwCUnLpntcrXk5XVDCNv/5RyWpRThkGOV7GetKkQ0qAY8hCzWK6oqnAhDZ
cjlYVdWfqOw3DIOX6EDNBgAqHarRVxyF9QZdOaXSyPJ0ueD2BYJEBgaCGQ8rAaU/
Qc123V5LTXDZW4CcsPBDyhy4v+c8hClAyw/IkJlfBqxB9D+/wvIMHgECZ4ptP6o=
-----END CERTIFICATE-----`

// ISRG Root YR (ฉบับที่ ISRG Root X1 เซ็นรับรอง) — หมดอายุ 2 ก.ย. 2032
// SHA-256 07:26:39:D0:B1:40:D5:BF:FA:E1:6A:D9:C3:F6:CC:60:86:04:06:21:F5:1E:E6:1A:6D:46:A8:91:5C:07:CF:76
const ISRG_ROOT_YR_BY_X1 = `-----BEGIN CERTIFICATE-----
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
-----END CERTIFICATE-----`

const EXTRA_CERTIFICATES = [LETS_ENCRYPT_YR1, ISRG_ROOT_YR_BY_X1]

let added = false

/** เพิ่มใบตัวกลางเข้าชุดใบรับรองที่เชื่อถือของทั้งโปรเซส (เรียกซ้ำได้ ทำจริงครั้งเดียว) */
export function trustExtraCertificates() {
  if (added) return
  added = true
  // ต้องใช้ Node 22.19+ หรือ 24.5+ ถ้าไม่มี ก็แค่ดึง Air4Thai ไม่ได้เหมือนเดิม (บอทใช้ค่าประมาณแทน)
  if (typeof tls.setDefaultCACertificates !== 'function' || typeof tls.getCACertificates !== 'function') {
    console.warn(`Node ${process.version} เพิ่มใบรับรองไม่ได้ — ค่าฝุ่นจาก Air4Thai อาจดึงไม่ได้`)
    return
  }
  try {
    addTrusted(EXTRA_CERTIFICATES)
  } catch (error) {
    console.warn('เพิ่มใบรับรองไม่สำเร็จ — ค่าฝุ่นจาก Air4Thai อาจดึงไม่ได้', error)
  }
}

function addTrusted(pems) {
  const current = tls.getCACertificates('default')
  const missing = pems.filter((pem) => !current.includes(pem))
  if (missing.length) tls.setDefaultCACertificates([...current, ...missing])
}

// ---------- หาใบตัวกลางที่ขาดเอง (เผื่อ Let's Encrypt เปลี่ยนใบตัวกลาง) ----------

const MISSING_ISSUER_CODES = new Set([
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'UNABLE_TO_GET_ISSUER_CERT',
])
const STEP_TIMEOUT_MS = 5000
const MAX_CERT_BYTES = 16 * 1024
const MAX_HOPS = 3
// หาไม่สำเร็จ → เว้นไว้ 10 นาทีค่อยลองใหม่ (ไม่ยิงซ้ำทุกครั้งที่มีคนกดเมนู)
const RETRY_AFTER_FAIL_MS = 10 * 60 * 1000

let learning = null
let lastFailedAt = 0

/** error ของ fetch ที่เกิดจาก "เว็บส่งใบรับรองตัวกลางมาไม่ครบ" ไหม */
export function isMissingIssuerError(error) {
  return MISSING_ISSUER_CODES.has(error?.cause?.code ?? error?.code)
}

/**
 * หาใบตัวกลางที่เว็บ host ไม่ได้ส่งมา แล้วเพิ่มเข้าชุดใบที่เชื่อถือ
 * เพิ่มเฉพาะใบที่ตรวจแล้วว่า (1) เซ็นใบก่อนหน้าจริง (2) เป็นใบ CA ที่ยังไม่หมดอายุ
 * (3) ต่อสายไปถึงใบที่เชื่อถืออยู่แล้วได้ — ใบรากแปลกหน้า (เซ็นตัวเอง) ไม่เพิ่มเด็ดขาด
 * @returns {Promise<boolean>} true = เพิ่มใบใหม่แล้ว ลองดึงใหม่ได้
 */
export function learnMissingIssuer(host) {
  if (learning) return learning
  if (Date.now() - lastFailedAt < RETRY_AFTER_FAIL_MS) return Promise.resolve(false)
  learning = findMissingIssuers(host)
    .then((certs) => {
      addTrusted(certs.map((cert) => cert.toString()))
      console.info(`เพิ่มใบรับรองตัวกลางของ ${host}:`, certs.map((cert) => cert.subject.replace(/\n/g, ', ')).join(' | '))
      return true
    })
    .catch((error) => {
      lastFailedAt = Date.now()
      console.warn(`หาใบรับรองตัวกลางของ ${host} ไม่สำเร็จ:`, error.message)
      return false
    })
    .finally(() => {
      learning = null
    })
  return learning
}

async function findMissingIssuers(host) {
  if (typeof tls.setDefaultCACertificates !== 'function' || typeof tls.getCACertificates !== 'function') {
    throw new Error(`Node ${process.version} เพิ่มใบรับรองไม่ได้`)
  }
  const trusted = tls.getCACertificates('default').map((pem) => new X509Certificate(pem))
  const signedByTrusted = (cert) => trusted.some((ca) => ca.subject === cert.issuer && cert.verify(ca.publicKey))

  let current = await readServerCertificate(host)
  const found = []
  for (let hop = 0; hop < MAX_HOPS; hop += 1) {
    if (signedByTrusted(current)) {
      if (!found.length) throw new Error('ใบตัวกลางที่ต้องใช้มีอยู่แล้ว แต่ยังต่อไม่ผ่าน (ปัญหาอื่น)')
      return found
    }
    const url = /CA Issuers - URI:(https?:\/\/\S+)/.exec(current.infoAccess ?? '')?.[1]
    if (!url) throw new Error('ใบรับรองไม่มีลิงก์ CA Issuers')
    const issuer = await downloadCertificate(url)
    if (issuer.subject !== current.issuer || !current.verify(issuer.publicKey)) {
      throw new Error(`ใบจาก ${url} ไม่ได้เซ็นใบก่อนหน้า`)
    }
    if (!issuer.ca) throw new Error(`ใบจาก ${url} ไม่ใช่ใบ CA`)
    if (issuer.subject === issuer.issuer) throw new Error(`ใบจาก ${url} เป็นใบรากที่ไม่รู้จัก — ไม่เพิ่ม`)
    const now = Date.now()
    if (!(Date.parse(issuer.validFrom) <= now && now <= Date.parse(issuer.validTo))) {
      throw new Error(`ใบจาก ${url} หมดอายุหรือยังไม่เริ่มใช้`)
    }
    found.push(issuer)
    current = issuer
  }
  throw new Error('สายใบรับรองยาวเกินไป')
}

/** อ่านใบรับรองของเว็บ (แค่อ่านใบ ไม่ส่งข้อมูลอะไรไป) */
function readServerCertificate(host) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host, port: 443, servername: host, rejectUnauthorized: false })
    socket.setTimeout(STEP_TIMEOUT_MS, () => socket.destroy(new Error(`ต่อ ${host} ไม่ทันเวลา`)))
    socket.once('secureConnect', () => {
      const cert = socket.getPeerX509Certificate()
      socket.destroy()
      if (cert) resolve(cert)
      else reject(new Error(`${host} ไม่ส่งใบรับรองมา`))
    })
    socket.once('error', reject)
  })
}

async function downloadCertificate(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(STEP_TIMEOUT_MS) })
  if (!response.ok) throw new Error(`โหลด ${url} ไม่ได้ (HTTP ${response.status})`)
  const bytes = Buffer.from(await response.arrayBuffer())
  if (!bytes.length || bytes.length > MAX_CERT_BYTES) throw new Error(`ไฟล์จาก ${url} ขนาดผิดปกติ`)
  return new X509Certificate(bytes)
}
