import React from 'react'
import { supabase, configured, fmtDate, waLink, uploadPhoto, POST_CATEGORIES, SERVICE_KINDS } from '../lib.js'
import SEED_POSTS from '../seedPosts.json'

// ── تسجيل الدخول ─────────────────────────────────────────
function Login({ onIn }) {
  const [email, setEmail] = React.useState('')
  const [pass, setPass] = React.useState('')
  const [mode, setMode] = React.useState('in')
  const [first, setFirst] = React.useState(false)
  const [msg, setMsg] = React.useState(null)
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    if (configured) supabase.rpc('admins_empty').then(({ data }) => { setFirst(!!data); if (data) setMode('up') })
  }, [])

  const go = async (e) => {
    e.preventDefault()
    setMsg(null); setBusy(true)
    try {
      if (mode === 'up') {
        const { data, error } = await supabase.auth.signUp({ email, password: pass, options: { emailRedirectTo: `${window.location.origin}/#/admin` } })
        if (error) throw error
        if (!data.session) { setMsg({ t: 'info', s: 'أرسلنا رسالة تأكيد إلى بريدك. افتحها ثم ارجع وسجّل الدخول.' }); return }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pass })
        if (error) throw error
      }
      onIn()
    } catch (ex) {
      setMsg({ t: 'err', s: ex.message === 'Invalid login credentials' ? 'البريد أو كلمة المرور غير صحيحة.' : ex.message })
    } finally { setBusy(false) }
  }

  return (
    <form className="card" style={{ maxWidth: 420, margin: '0 auto' }} onSubmit={go}>
      <h1 className="page-title">دخول الإدارة</h1>
      {first && <div className="note info">لا يوجد مدير بعد — أول حساب يُنشأ هنا يصبح مدير التطبيق.</div>}
      <div className="field"><label>البريد الإلكتروني</label><input className="input" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
      <div className="field"><label>كلمة المرور</label><input className="input" dir="ltr" type="password" minLength={8} value={pass} onChange={(e) => setPass(e.target.value)} required /></div>
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
      <div className="actions">
        <button className="btn" disabled={busy}>{mode === 'up' ? 'إنشاء حساب المدير' : 'دخول'}</button>
        {first && <button type="button" className="btn ghost" onClick={() => setMode(mode === 'up' ? 'in' : 'up')}>{mode === 'up' ? 'لدي حساب' : 'إنشاء حساب'}</button>}
      </div>
    </form>
  )
}

// ── الأعضاء ──────────────────────────────────────────────
function Members() {
  const [rows, setRows] = React.useState([])
  const [tab, setTab] = React.useState('pending')
  const [q, setQ] = React.useState('')
  const load = React.useCallback(() => supabase.from('members').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows(data || [])), [])
  React.useEffect(() => { load() }, [load])

  const cardLink = (m) => `${window.location.origin}/#/card/${m.card_token}`
  const approve = async (m) => {
    const { error } = await supabase.rpc('approve_member', { p_id: m.id })
    if (error) return alertMsg(error.message)
    load()
  }
  const setStatus = async (m, status) => { await supabase.from('members').update({ status }).eq('id', m.id); load() }
  const setTitle = async (m, title) => { await supabase.from('members').update({ title }).eq('id', m.id); load() }
  const remove = async (m) => { if (window.confirm(`حذف ${m.full_name} نهائياً؟`)) { await supabase.from('members').delete().eq('id', m.id); load() } }

  const counts = rows.reduce((a, r) => ({ ...a, [r.status]: (a[r.status] || 0) + 1 }), {})
  const shown = rows.filter((r) => (tab === 'all' || r.status === tab) && (!q || `${r.full_name} ${r.phone} ${r.member_no || ''} ${r.skills || ''} ${r.area || ''}`.includes(q)))

  const exportCsv = () => {
    const head = ['رقم العضوية', 'الاسم', 'الهاتف', 'الصفة', 'الحي', 'المهارات', 'متطوع', 'الحالة', 'الإصدار', 'الانتهاء']
    const lines = rows.map((r) => [r.member_no, r.full_name, r.phone, r.title, r.area, r.skills, r.is_volunteer ? 'نعم' : 'لا', r.status, r.issued_at, r.expires_at].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    const blob = new Blob(['﻿' + [head.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'أعضاء-سواعد-دوبا.csv'; a.click()
  }

  return (
    <>
      <div className="tabs">
        {[['pending', 'بانتظار الاعتماد'], ['approved', 'معتمدون'], ['suspended', 'موقوفون'], ['rejected', 'مرفوضون'], ['all', 'الكل']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l} ({k === 'all' ? rows.length : counts[k] || 0})</button>
        ))}
      </div>
      <div className="actions" style={{ marginBottom: 12 }}>
        <input className="input" style={{ maxWidth: 300 }} placeholder="بحث بالاسم أو الهاتف أو المهارة…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn ghost sm" onClick={exportCsv}>تصدير Excel (CSV)</button>
      </div>
      <div className="list">
        {shown.map((m) => (
          <div className="item" key={m.id}>
            <div className="head">
              {m.photo_url ? <img className="avatar" src={m.photo_url} alt="" /> : <span className="avatar" />}
              <div>
                <b>{m.full_name}</b> {m.member_no && <span className="muted" dir="ltr">· {m.member_no}</span>}
                <div className="meta"><span dir="ltr">{m.phone}</span> · {m.area || '—'} · {m.skills || 'بدون مهارات مذكورة'}{m.is_volunteer ? ' · متطوع' : ''}</div>
              </div>
              <span className={`badge ${m.status}`} style={{ marginInlineStart: 'auto' }}>{{ pending: 'بانتظار', approved: 'معتمد', rejected: 'مرفوض', suspended: 'موقوف' }[m.status]}</span>
            </div>
            <div className="meta">قدّم في {fmtDate(m.created_at)}{m.expires_at ? ` · صالحة حتى ${fmtDate(m.expires_at)}` : ''}</div>
            <div className="actions">
              <select className="input" style={{ width: 'auto', padding: '4px 8px' }} value={m.title} onChange={(e) => setTitle(m, e.target.value)}>
                {['عضو', 'متطوع', 'عضو مؤسس', 'مشرف ميداني', 'عضو مجلس إدارة', 'رئيس المنظمة'].map((t) => <option key={t}>{t}</option>)}
              </select>
              {m.status !== 'approved' && <button className="btn sm" onClick={() => approve(m)}>اعتماد وإصدار البطاقة</button>}
              {m.status === 'pending' && <button className="btn ghost sm" onClick={() => setStatus(m, 'rejected')}>رفض</button>}
              {m.status === 'approved' && <button className="btn ghost sm" onClick={() => setStatus(m, 'suspended')}>إيقاف</button>}
              <a className="btn ghost sm" href={cardLink(m)} target="_blank" rel="noreferrer">البطاقة</a>
              <a className="btn gold sm" target="_blank" rel="noreferrer"
                href={waLink(m.phone, m.status === 'approved'
                  ? `مرحباً ${m.full_name}، تم اعتماد عضويتك في منظمة سواعد دوبا للبناء الخيرية برقم ${m.member_no}.\nبطاقتك: ${cardLink(m)}`
                  : `مرحباً ${m.full_name}، بخصوص طلب عضويتك في منظمة سواعد دوبا: ${cardLink(m)}`)}>واتساب</a>
              <button className="btn danger sm" onClick={() => remove(m)}>حذف</button>
            </div>
          </div>
        ))}
        {!shown.length && <p className="muted">لا يوجد أحد هنا.</p>}
      </div>
    </>
  )
}

// ── طلبات الخدمة ─────────────────────────────────────────
function Requests() {
  const [rows, setRows] = React.useState([])
  const [tab, setTab] = React.useState('new')
  const [kind, setKind] = React.useState('')
  const load = React.useCallback(() => supabase.from('requests').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows(data || [])), [])
  React.useEffect(() => { load() }, [load])
  const upd = async (r, patch) => { await supabase.from('requests').update(patch).eq('id', r.id); load() }
  const counts = rows.reduce((a, r) => ({ ...a, [r.status]: (a[r.status] || 0) + 1 }), {})
  const shown = rows.filter((r) => (tab === 'all' || r.status === tab) && (!kind || r.kind === kind))
  return (
    <>
      <div className="tabs">
        {[['new', 'جديدة'], ['in_progress', 'قيد المتابعة'], ['done', 'تمت'], ['rejected', 'مرفوضة'], ['all', 'الكل']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l} ({k === 'all' ? rows.length : counts[k] || 0})</button>
        ))}
        <select className="input" style={{ width: 'auto', padding: '4px 8px' }} value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">كل الأنواع</option>
          {SERVICE_KINDS.map((k) => <option key={k}>{k}</option>)}
        </select>
      </div>
      <div className="list">
        {shown.map((r) => (
          <div className="item" key={r.id}>
            <div className="head">
              <b>{r.name}</b><span className="muted" dir="ltr">{r.phone}</span>
              <span className="badge in_progress">{r.kind}</span>
              <span className={`badge ${r.status}`} style={{ marginInlineStart: 'auto' }}>{{ new: 'جديد', in_progress: 'قيد المتابعة', done: 'تم', rejected: 'مرفوض' }[r.status]}</span>
            </div>
            <div className="meta">{r.area || '—'}{r.family_size ? ` · ${r.family_size} أفراد` : ''} · {fmtDate(r.created_at)}</div>
            {r.details && <div style={{ whiteSpace: 'pre-wrap' }}>{r.details}</div>}
            <input className="input" placeholder="ملاحظة داخلية…" defaultValue={r.admin_note || ''} onBlur={(e) => e.target.value !== (r.admin_note || '') && upd(r, { admin_note: e.target.value })} />
            <div className="actions">
              {r.status !== 'in_progress' && <button className="btn sm" onClick={() => upd(r, { status: 'in_progress' })}>قيد المتابعة</button>}
              {r.status !== 'done' && <button className="btn sm" onClick={() => upd(r, { status: 'done' })}>تمت الخدمة</button>}
              {r.status !== 'rejected' && <button className="btn ghost sm" onClick={() => upd(r, { status: 'rejected' })}>رفض</button>}
              <a className="btn gold sm" target="_blank" rel="noreferrer" href={waLink(r.phone, `مرحباً ${r.name}، معك منظمة سواعد دوبا بخصوص طلبك (${r.kind}).`)}>واتساب</a>
            </div>
          </div>
        ))}
        {!shown.length && <p className="muted">لا توجد طلبات هنا.</p>}
      </div>
    </>
  )
}

// ── التوعية ──────────────────────────────────────────────
function Posts() {
  const blank = { title: '', body: '', category: POST_CATEGORIES[0], image_url: '', published: true }
  const [rows, setRows] = React.useState([])
  const [f, setF] = React.useState(blank)
  const [editing, setEditing] = React.useState(null)
  const [busy, setBusy] = React.useState(false)
  const load = React.useCallback(() => supabase.from('posts').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows(data || [])), [])
  React.useEffect(() => { load() }, [load])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    const row = { title: f.title, body: f.body, category: f.category, image_url: f.image_url || null, published: f.published }
    const { error } = editing ? await supabase.from('posts').update(row).eq('id', editing) : await supabase.from('posts').insert(row)
    setBusy(false)
    if (error) return alertMsg(error.message)
    setF(blank); setEditing(null); load()
  }
  const pickImg = async (e) => {
    const file = e.target.files?.[0]; if (!file) return
    setBusy(true)
    try { setF({ ...f, image_url: await uploadPhoto(file, 'posts') }) } catch (ex) { alertMsg(ex.message) } finally { setBusy(false) }
  }

  const missingSeed = SEED_POSTS.filter((sp) => !rows.some((r) => r.title === sp.title))
  const addSeed = async () => {
    setBusy(true)
    for (const sp of missingSeed) {
      const { error } = await supabase.from('posts').insert({ ...sp, published: true })
      if (error) { setBusy(false); return alertMsg(error.message) }
      await new Promise((r) => setTimeout(r, 300))
    }
    setBusy(false); load()
  }

  return (
    <>
      {missingSeed.length > 0 && (
        <div className="note info" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span>جاهزة للنشر: {missingSeed.length} مواد (3 توعية + إعلانات: نفير النظافة، كيس الصائم، دعم المدارس).</span>
          <button className="btn sm" disabled={busy} onClick={addSeed}>{busy ? 'جارِ النشر…' : 'نشر المواد الجاهزة'}</button>
        </div>
      )}
      <form className="card" onSubmit={save}>
        <h3 style={{ marginTop: 0, color: 'var(--navy)' }}>{editing ? 'تعديل مادة' : 'مادة توعية جديدة'}</h3>
        <div className="row2">
          <div className="field"><label>العنوان</label><input className="input" value={f.title} onChange={set('title')} required /></div>
          <div className="field"><label>القسم</label><select className="input" value={f.category} onChange={set('category')}>{POST_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
        </div>
        <div className="field"><label>النص</label><textarea className="input" style={{ minHeight: 180 }} value={f.body} onChange={set('body')} required /></div>
        <div className="field">
          <label>صورة (اختياري)</label>
          <input className="input" type="file" accept="image/*" onChange={pickImg} />
          {f.image_url && <img src={f.image_url} alt="" style={{ maxWidth: 220, borderRadius: 10 }} />}
        </div>
        <label className="check"><input type="checkbox" checked={f.published} onChange={set('published')} /> منشورة للجميع</label>
        <div className="spacer" />
        <div className="actions">
          <button className="btn" disabled={busy}>{editing ? 'حفظ التعديل' : 'نشر'}</button>
          {editing && <button type="button" className="btn ghost" onClick={() => { setEditing(null); setF(blank) }}>إلغاء</button>}
        </div>
      </form>
      <div className="spacer" />
      <div className="list">
        {rows.map((p) => (
          <div className="item" key={p.id}>
            <div className="head"><b>{p.title}</b><span className="cat">{p.category}</span>{!p.published && <span className="badge pending">مسودة</span>}<span className="meta" style={{ marginInlineStart: 'auto' }}>{fmtDate(p.created_at)}</span></div>
            <div className="actions">
              <button className="btn ghost sm" onClick={() => { setEditing(p.id); setF({ ...blank, ...p, image_url: p.image_url || '' }); window.scrollTo(0, 0) }}>تعديل</button>
              <button className="btn danger sm" onClick={async () => { if (window.confirm('حذف المادة؟')) { await supabase.from('posts').delete().eq('id', p.id); load() } }}>حذف</button>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function alertMsg(s) { window.alert(s) }

function Overview() {
  const [s, setS] = React.useState(null)
  React.useEffect(() => {
    Promise.all([
      supabase.from('members').select('status,is_volunteer'),
      supabase.from('requests').select('status'),
      supabase.from('posts').select('id', { count: 'exact', head: true }),
    ]).then(([m, r, p]) => {
      const mm = m.data || [], rr = r.data || []
      setS({
        approved: mm.filter((x) => x.status === 'approved').length,
        pending: mm.filter((x) => x.status === 'pending').length,
        volunteers: mm.filter((x) => x.is_volunteer && x.status === 'approved').length,
        reqNew: rr.filter((x) => x.status === 'new').length,
        reqDone: rr.filter((x) => x.status === 'done').length,
        posts: p.count || 0,
      })
    })
  }, [])
  if (!s) return null
  return (
    <div className="stats">
      <div className="stat"><b>{s.approved}</b><span>عضو معتمد</span></div>
      <div className="stat"><b>{s.pending}</b><span>طلب عضوية بانتظار</span></div>
      <div className="stat"><b>{s.volunteers}</b><span>متطوع</span></div>
      <div className="stat"><b>{s.reqNew}</b><span>طلب خدمة جديد</span></div>
      <div className="stat"><b>{s.reqDone}</b><span>خدمة منجزة</span></div>
      <div className="stat"><b>{s.posts}</b><span>مادة توعية</span></div>
    </div>
  )
}

export default function Admin() {
  const [state, setState] = React.useState('loading')
  const [tab, setTab] = React.useState('members')
  const [email, setEmail] = React.useState('')
  const [seeded, setSeeded] = React.useState(false)

  const check = React.useCallback(async () => {
    if (!configured) return setState('out')
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return setState('out')
    setEmail(session.user.email)
    const { data } = await supabase.rpc('claim_first_admin')
    setState(data ? 'in' : 'denied')
  }, [])
  React.useEffect(() => {
    check()
    if (!configured) return
    const { data } = supabase.auth.onAuthStateChange(() => check())
    return () => data.subscription.unsubscribe()
  }, [check])

  // أول دخول للمدير: تُنشر المواد الجاهزة تلقائياً إذا لم توجد أي مادة توعية بعد
  React.useEffect(() => {
    if (state !== 'in') return
    ;(async () => {
      const { count } = await supabase.from('posts').select('id', { count: 'exact', head: true })
      if (count) return
      for (const sp of SEED_POSTS) {
        await supabase.from('posts').insert({ ...sp, published: true })
        await new Promise((r) => setTimeout(r, 300))
      }
      setSeeded(true)
    })()
  }, [state])

  if (state === 'loading') return <p className="muted">جارِ التحميل…</p>
  if (state === 'out') return <Login onIn={check} />
  if (state === 'denied') return (
    <div className="card center">
      <p>الحساب {email} ليس من مدراء المنظمة.</p>
      <button className="btn ghost" onClick={() => supabase.auth.signOut()}>خروج</button>
    </div>
  )
  return (
    <>
      <div className="actions" style={{ alignItems: 'center', marginBottom: 10 }}>
        <h1 className="page-title" style={{ margin: 0 }}>لوحة الإدارة</h1>
        <span className="muted" style={{ marginInlineStart: 'auto' }} dir="ltr">{email}</span>
        <button className="btn ghost sm" onClick={() => supabase.auth.signOut()}>خروج</button>
      </div>
      {seeded && <div className="note ok">تم نشر 6 مواد توعية وإعلانات جاهزة — تجدها في صفحة «التوعية».</div>}
      <Overview key={seeded ? 's' : 'n'} />
      <div className="tabs">
        {[['members', 'الأعضاء والمتطوعون'], ['requests', 'طلبات الخدمة'], ['posts', 'التوعية']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {tab === 'members' && <Members />}
      {tab === 'requests' && <Requests />}
      {tab === 'posts' && <Posts />}
    </>
  )
}
