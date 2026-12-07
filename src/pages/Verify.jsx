import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase, configured, fmtDate } from '../lib.js'

const LABEL = { approved: 'عضوية سارية ✅', expired: 'منتهية الصلاحية', suspended: 'موقوفة', pending: 'قيد المراجعة', rejected: 'غير معتمدة' }

export default function Verify() {
  const { no } = useParams()
  const nav = useNavigate()
  const [q, setQ] = React.useState(no || '')
  const [r, setR] = React.useState(undefined)

  React.useEffect(() => {
    if (!no || !configured) { setR(undefined); return }
    setR('loading')
    supabase.rpc('verify_member', { p_no: no }).then(({ data }) => setR(data?.[0] || null))
  }, [no])

  return (
    <div className="verify">
      <h1 className="page-title">التحقق من بطاقة عضوية</h1>
      <form className="actions" style={{ justifyContent: 'center', marginBottom: 16 }}
        onSubmit={(e) => { e.preventDefault(); if (q.trim()) nav(`/verify/${q.trim().toUpperCase()}`) }}>
        <input className="input" dir="ltr" style={{ maxWidth: 220, textAlign: 'center' }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="SD-TAF-0001" />
        <button className="btn">تحقق</button>
      </form>
      {r === 'loading' && <p className="muted">جارِ التحقق…</p>}
      {r === null && <div className="note err">لا توجد بطاقة بهذا الرقم.</div>}
      {r && r !== 'loading' && (
        <div className="card">
          {r.photo_url && <img className="ph" src={r.photo_url} alt="" />}
          <p className="big">{r.full_name}</p>
          <p>{r.title} · رقم {no}</p>
          <span className={`badge ${r.status}`}>{LABEL[r.status] || r.status}</span>
          <p className="muted">تنتهي في {fmtDate(r.expires_at)}</p>
        </div>
      )}
    </div>
  )
}
