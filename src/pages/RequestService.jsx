import React from 'react'
import { supabase, configured, SERVICE_KINDS } from '../lib.js'
import PhoneInput, { validPhone } from '../components/PhoneInput.jsx'

export default function RequestService() {
  const empty = { name: '', phone: '', area: '', kind: SERVICE_KINDS[0], family_size: '', details: '' }
  const [f, setF] = React.useState(empty)
  const [busy, setBusy] = React.useState(false)
  const [msg, setMsg] = React.useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setMsg(null)
    if (!validPhone(f.phone)) return setMsg({ t: 'err', s: 'رقم الهاتف غير صحيح.' })
    setBusy(true)
    const { error } = await supabase.from('requests').insert({
      name: f.name.trim(), phone: f.phone.trim(), area: f.area, kind: f.kind,
      family_size: f.family_size ? Number(f.family_size) : null, details: f.details,
    })
    setBusy(false)
    if (error) return setMsg({ t: 'err', s: 'تعذّر الإرسال، حاول مرة أخرى.' })
    setF(empty)
    setMsg({ t: 'ok', s: 'وصل طلبك للمنظمة، وسيتواصل معك أحد المسؤولين على رقمك. بياناتك سرية ولا يطّلع عليها إلا الإدارة.' })
  }

  return (
    <>
      <h1 className="page-title">اطلب خدمة أو مساعدة</h1>
      <p className="lead">طلبك يصل للإدارة مباشرة، ولا يظهر لأي شخص آخر.</p>
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
      <form className="card" onSubmit={submit}>
        <div className="row2">
          <div className="field">
            <label>الاسم *</label>
            <input className="input" value={f.name} onChange={set('name')} required />
          </div>
          <div className="field">
            <label>رقم الهاتف *</label>
            <PhoneInput value={f.phone} onChange={(v) => setF((x) => ({ ...x, phone: v }))} required />
          </div>
        </div>
        <div className="row2">
          <div className="field">
            <label>نوع الخدمة</label>
            <select className="input" value={f.kind} onChange={set('kind')}>
              {SERVICE_KINDS.map((k) => <option key={k}>{k}</option>)}
            </select>
          </div>
          <div className="field">
            <label>عدد أفراد الأسرة</label>
            <input className="input" type="number" min="1" max="40" value={f.family_size} onChange={set('family_size')} />
          </div>
        </div>
        <div className="field">
          <label>الحي / القرية (أو مدينة الإقامة خارج السودان)</label>
          <input className="input" value={f.area} onChange={set('area')} />
        </div>
        <div className="field">
          <label>تفاصيل الطلب</label>
          <textarea className="input" maxLength={2000} value={f.details} onChange={set('details')} placeholder="اشرح احتياجك باختصار" />
        </div>
        <button className="btn" disabled={busy || !configured}>{busy ? 'جارِ الإرسال…' : 'إرسال الطلب'}</button>
      </form>
    </>
  )
}
