import React from 'react'
import { useParams, Link } from 'react-router-dom'
import { toPng } from 'html-to-image'
import { jsPDF } from 'jspdf'
import { supabase, configured, fmtDate } from '../lib.js'
import { CardFront, CardBack, Scaled } from '../components/IdCard.jsx'

const STATUS = {
  pending: 'طلبك قيد المراجعة لدى الإدارة.',
  rejected: 'نعتذر، لم يُعتمد طلبك. تواصل مع المنظمة لمزيد من التفاصيل.',
  suspended: 'هذه العضوية موقوفة حالياً.',
}

export default function MyCard() {
  const { token } = useParams()
  const [m, setM] = React.useState(undefined)
  const [busy, setBusy] = React.useState('')
  const frontRef = React.useRef(null)
  const backRef = React.useRef(null)

  React.useEffect(() => {
    if (!configured) return setM(null)
    supabase.rpc('get_card', { p_token: token }).then(({ data }) => setM(data?.[0] || null))
  }, [token])

  if (m === undefined) return <p className="muted">جارِ التحميل…</p>
  if (!m) return <div className="card">الرابط غير صحيح. <Link to="/join">قدّم طلب عضوية</Link></div>

  const verifyUrl = `${window.location.origin}/#/verify/${m.member_no || ''}`

  const snap = async (el) => {
    const node = el.querySelector('.idcard')
    return toPng(node, { pixelRatio: 2, cacheBust: true, width: 844, height: 532, style: { transform: 'none' } })
  }
  const savePng = async () => {
    setBusy('png')
    try {
      for (const [el, side] of [[frontRef.current, 'الوجه'], [backRef.current, 'الخلف']]) {
        const url = await snap(el)
        const a = document.createElement('a')
        a.href = url
        a.download = `بطاقة-${m.member_no}-${side}.png`
        a.click()
      }
    } finally { setBusy('') }
  }
  const savePdf = async () => {
    setBusy('pdf')
    try {
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [85.6, 54] })
      pdf.addImage(await snap(frontRef.current), 'PNG', 0, 0, 85.6, 54)
      pdf.addPage([85.6, 54], 'landscape')
      pdf.addImage(await snap(backRef.current), 'PNG', 0, 0, 85.6, 54)
      pdf.save(`بطاقة-${m.member_no}.pdf`)
    } finally { setBusy('') }
  }

  if (m.status !== 'approved') {
    return (
      <div className="card center">
        <h1 className="page-title">حالة طلب العضوية</h1>
        <p className="big"><b>{m.full_name}</b></p>
        <span className={`badge ${m.status}`}>{{ pending: 'قيد المراجعة', rejected: 'غير معتمد', suspended: 'موقوفة' }[m.status]}</span>
        <p>{STATUS[m.status]}</p>
        <p className="muted">احتفظ بهذا الرابط، وستظهر بطاقتك هنا فور الاعتماد.</p>
      </div>
    )
  }

  const expired = m.expires_at && new Date(m.expires_at) < new Date()
  return (
    <>
      <h1 className="page-title">بطاقة العضوية</h1>
      <p className="lead">صالحة حتى {fmtDate(m.expires_at)}. {expired && <b style={{ color: 'var(--bad)' }}>— منتهية، راجع المنظمة للتجديد.</b>}</p>
      <div className="actions no-print" style={{ marginBottom: 14 }}>
        <button className="btn" onClick={savePdf} disabled={!!busy}>{busy === 'pdf' ? 'جارِ التجهيز…' : 'تنزيل PDF للطباعة'}</button>
        <button className="btn gold" onClick={savePng} disabled={!!busy}>{busy === 'png' ? 'جارِ التجهيز…' : 'تنزيل كصورة'}</button>
      </div>
      <div className="idcard-wrap">
        <div ref={frontRef} style={{ width: '100%' }}><Scaled><CardFront m={m} /></Scaled></div>
        <div ref={backRef} style={{ width: '100%' }}><Scaled><CardBack m={m} verifyUrl={verifyUrl} /></Scaled></div>
      </div>
    </>
  )
}
