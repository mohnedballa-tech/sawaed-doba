import React from 'react'
import QRCode from 'qrcode'
import { ORG, fmtDate } from '../lib.js'

const TICKER = Array(8).fill(`${ORG.name} • ${ORG.en}`).join(' • ')

export function CardFront({ m }) {
  return (
    <div className="idcard idf">
      <div className="band">
        <img src="/logo.png" alt="" crossOrigin="anonymous" />
        <div>
          <h2>{ORG.name}</h2>
          <small>بطاقة عضوية</small>
        </div>
      </div>
      <div className="body">
        <div className="fields">
          <div>
            <div className="fl">الاسم</div>
            <div className="fv">{m.full_name}</div>
          </div>
          <div className="r2">
            <div>
              <div className="fl">رقم العضوية</div>
              <div className="fv no">{m.member_no || 'SD-TAF-0000'}</div>
            </div>
            <div>
              <div className="fl">الصفة</div>
              <div className="fv">{m.title}</div>
            </div>
          </div>
          <div className="r3">
            <div>
              <div className="fl">رقم الهاتف</div>
              <div className="fv" dir="ltr" style={{ textAlign: 'right' }}>{m.phone}</div>
            </div>
            <div>
              <div className="fl">تاريخ الإصدار</div>
              <div className="fv">{fmtDate(m.issued_at)}</div>
            </div>
            <div>
              <div className="fl">تاريخ الانتهاء</div>
              <div className="fv">{fmtDate(m.expires_at)}</div>
            </div>
          </div>
          <div style={{ maxWidth: 360 }}>
            <div className="fl">توقيع المسؤول المختص</div>
            <div className="fv" />
          </div>
        </div>
        <div className="photo">
          {m.photo_url ? <img src={m.photo_url} alt="" crossOrigin="anonymous" /> : <div className="ph">الصورة</div>}
          <div className="stamp">مكان الختم</div>
        </div>
      </div>
      <div className="ticker">{TICKER}</div>
    </div>
  )
}

export function CardBack({ m, verifyUrl }) {
  const [qr, setQr] = React.useState('')
  React.useEffect(() => {
    QRCode.toDataURL(verifyUrl, { margin: 1, width: 320, color: { dark: '#0a0f4d', light: '#ffffff' } }).then(setQr)
  }, [verifyUrl])
  return (
    <div className="idcard idb">
      <div className="top">
        <img src="/logo.png" alt="" crossOrigin="anonymous" />
        <h3>{ORG.name}</h3>
        <div className="ln" />
      </div>
      <div className="content">
        <ul>
          <li>حامل هذه البطاقة يعمل في مجال العمل الخيري، الرجاء تسهيل مهمته.</li>
          <li>هذه البطاقة شخصية ولا تُقبل إلا بختم المنظمة.</li>
          <li>في حال العثور عليها يُرجى تسليمها لأقرب مركز شرطة.</li>
          <li>صالحة لمدة ثلاثة أعوام من تاريخ الإصدار.</li>
        </ul>
        <div className="qrbox">
          {qr && <img src={qr} alt="QR" />}
          <small>رقم العضوية</small>
          <b>{m.member_no}</b>
        </div>
      </div>
      <div className="foot">✉ البريد الإلكتروني: <span dir="ltr">{ORG.email}</span></div>
    </div>
  )
}

// يصغّر البطاقة لتناسب عرض الشاشة مع بقاء أبعادها الأصلية للتصدير
export function Scaled({ children }) {
  const ref = React.useRef(null)
  const [s, setS] = React.useState(1)
  React.useEffect(() => {
    const fit = () => {
      const w = ref.current?.parentElement?.clientWidth || 844
      setS(Math.min(1, w / 844))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  return (
    <div ref={ref} style={{ width: 844 * s, height: 532 * s }}>
      <div className="idcard-scale" style={{ transform: `scale(${s})`, transformOrigin: 'top right', width: 844 }}>{children}</div>
    </div>
  )
}
