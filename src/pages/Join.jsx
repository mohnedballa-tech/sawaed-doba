import React from 'react'
import { Link } from 'react-router-dom'
import { supabase, configured, uploadPhoto } from '../lib.js'
import PhoneInput, { validPhone } from '../components/PhoneInput.jsx'

export default function Join() {
  const [f, setF] = React.useState({ full_name: '', phone: '', title: 'عضو', area: '', skills: '', is_volunteer: false })
  const [photo, setPhoto] = React.useState(null)
  const [preview, setPreview] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [err, setErr] = React.useState('')
  const [token, setToken] = React.useState(() => { try { return localStorage.getItem('sd_card_token') || '' } catch { return '' } })
  const [fresh, setFresh] = React.useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const pick = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
  }

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    if (f.full_name.trim().split(/\s+/).length < 3) return setErr('اكتب الاسم ثلاثياً على الأقل.')
    if (!validPhone(f.phone)) return setErr('رقم الهاتف غير صحيح.')
    if (!photo) return setErr('أرفق صورة شخصية واضحة للبطاقة.')
    setBusy(true)
    try {
      const url = await uploadPhoto(photo, 'apply')
      const { data, error } = await supabase.rpc('apply_member', {
        p_full_name: f.full_name, p_phone: f.phone, p_title: f.is_volunteer ? 'متطوع' : f.title,
        p_area: f.area, p_skills: f.skills, p_is_volunteer: f.is_volunteer, p_photo_url: url,
      })
      if (error) throw error
      try { localStorage.setItem('sd_card_token', data) } catch {}
      setToken(data)
      setFresh(true)
    } catch (ex) {
      setErr(ex.message || 'تعذّر إرسال الطلب، حاول مرة أخرى.')
    } finally {
      setBusy(false)
    }
  }

  if (fresh && token) {
    const link = `${window.location.origin}/#/card/${token}`
    return (
      <div className="card center">
        <h1 className="page-title">تم استلام طلبك ✅</h1>
        <p>ستراجع الإدارة طلبك، وعند الاعتماد تظهر بطاقة عضويتك في هذا الرابط. احتفظ به — هو خاص بك وحدك:</p>
        <p dir="ltr" style={{ wordBreak: 'break-all' }}><a href={link}>{link}</a></p>
        <div className="actions" style={{ justifyContent: 'center' }}>
          <Link className="btn" to={`/card/${token}`}>متابعة الطلب</Link>
          <a className="btn gold" href={`https://wa.me/?text=${encodeURIComponent('رابط بطاقة عضويتي في سواعد دوبا:\n' + link)}`} target="_blank" rel="noreferrer">احفظه في واتساب</a>
        </div>
      </div>
    )
  }

  return (
    <>
      <h1 className="page-title">العضوية والتطوع</h1>
      <p className="lead">املأ البيانات، وبعد اعتماد الإدارة تستلم بطاقة عضوية رقمية برقم خاص ورمز QR.</p>
      {token && (
        <div className="note info">
          لديك طلب سابق من هذا الجهاز. <Link to={`/card/${token}`}>اعرض حالة طلبك وبطاقتك</Link>
        </div>
      )}
      {!configured && <div className="note err">التطبيق غير مربوط بقاعدة البيانات.</div>}
      <form className="card" onSubmit={submit}>
        <div className="field">
          <label>الاسم الكامل *</label>
          <input className="input" value={f.full_name} onChange={set('full_name')} placeholder="الاسم الثلاثي أو الرباعي" required />
        </div>
        <div className="row2">
          <div className="field">
            <label>رقم الهاتف (واتساب) *</label>
            <PhoneInput value={f.phone} onChange={(v) => setF((x) => ({ ...x, phone: v }))} required />
          </div>
          <div className="field">
            <label>الحي / القرية (أو مدينة الإقامة خارج السودان)</label>
            <input className="input" value={f.area} onChange={set('area')} />
          </div>
        </div>
        <div className="field">
          <label>المهنة والمهارات</label>
          <input className="input" value={f.skills} onChange={set('skills')} placeholder="مثال: معلم، كهربائي، ممرضة، بنّاء…" />
          <span className="hint">تساعدنا في توجيه المتطوعين حسب الحاجة.</span>
        </div>
        <label className="check">
          <input type="checkbox" checked={f.is_volunteer} onChange={set('is_volunteer')} />
          أرغب في التطوع الميداني مع المنظمة
        </label>
        <div className="spacer" />
        <div className="field">
          <label>صورة شخصية للبطاقة *</label>
          <input className="input" type="file" accept="image/*" onChange={pick} />
          <span className="hint">صورة واضحة للوجه بخلفية فاتحة.</span>
          {preview && <img src={preview} alt="" style={{ width: 110, height: 140, objectFit: 'cover', borderRadius: 10, border: '2px solid var(--gold)' }} />}
        </div>
        <p className="hint muted">بإرسال الطلب توافق على استخدام بياناتك لأغراض المنظمة فقط، ولا تُشارك مع أي جهة أخرى.</p>
        {err && <div className="note err">{err}</div>}
        <button className="btn" disabled={busy || !configured}>{busy ? 'جارِ الإرسال…' : 'إرسال طلب العضوية'}</button>
      </form>
    </>
  )
}
