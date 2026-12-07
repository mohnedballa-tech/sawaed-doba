import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY || ''
export const configured = !!(SUPABASE_URL && SUPABASE_KEY)

export const supabase = configured
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true } })
  : null

export const ORG = {
  name: 'منظمة سواعد دوبا للبناء الخيرية',
  short: 'سواعد دوبا',
  en: 'SAWAID DOBA CHARITY',
  email: 'info@sawaiddoba.org',
}

export const SERVICE_KINDS = ['مساعدة غذائية', 'مساعدة صحية / علاج', 'تعليم ورسوم دراسية', 'بناء أو ترميم مسكن', 'مياه وإصحاح', 'أخرى']
export const POST_CATEGORIES = ['توعية صحية', 'توعية مجتمعية', 'أخبار المنظمة', 'إعلان']

export const siteUrl = () => window.location.origin

export const fmtDate = (d) => {
  if (!d) return '—'
  const x = new Date(d)
  if (isNaN(x)) return d
  return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`
}

export async function uploadPhoto(file, folder = 'apply') {
  if (!file) return null
  if (file.size > 5 * 1024 * 1024) throw new Error('حجم الصورة أكبر من 5 ميجا')
  const blob = await shrinkImage(file, 900)
  const name = `${folder}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from('photos').upload(name, blob, { contentType: 'image/jpeg', upsert: false })
  if (error) throw error
  return supabase.storage.from('photos').getPublicUrl(name).data.publicUrl
}

// تصغير الصورة قبل الرفع لتوفير باقة الإنترنت
function shrinkImage(file, max) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * r)
      c.height = Math.round(img.height * r)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('تعذّر قراءة الصورة'))), 'image/jpeg', 0.85)
    }
    img.onerror = () => reject(new Error('تعذّر قراءة الصورة'))
    img.src = URL.createObjectURL(file)
  })
}

export const waLink = (phone, text) => {
  // الأرقام تُحفظ بصيغة دولية (+966… / +249…)؛ الرقم القديم بلا مفتاح يُعامل كسوداني
  let p = String(phone || '').replace(/[^\d+]/g, '')
  if (p.startsWith('+')) p = p.slice(1)
  else if (p.startsWith('00')) p = p.slice(2)
  else if (p.startsWith('0')) p = '249' + p.slice(1)
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`
}
