import React from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase, configured, fmtDate } from '../lib.js'
import { FALLBACK_POSTS } from './Awareness.jsx'

export default function Post() {
  const { id } = useParams()
  const [p, setP] = React.useState(undefined)
  React.useEffect(() => {
    if (id.startsWith('seed-')) return setP(FALLBACK_POSTS.find((x) => x.id === id) || null)
    if (!configured) return setP(null)
    supabase.from('posts').select('*').eq('id', id).maybeSingle().then(({ data }) => setP(data || null))
  }, [id])
  if (p === undefined) return <p className="muted">جارِ التحميل…</p>
  if (!p) return <p>المادة غير موجودة. <Link to="/awareness">رجوع</Link></p>
  const share = async () => {
    const url = window.location.href
    if (navigator.share) { try { await navigator.share({ title: p.title, url }) } catch {} }
    else { window.open(`https://wa.me/?text=${encodeURIComponent(p.title + '\n' + url)}`, '_blank') }
  }
  return (
    <article className="article">
      {p.image_url && <img className="cover" src={p.image_url} alt="" />}
      <span className="cat">{p.category} · {fmtDate(p.created_at)}</span>
      <h1>{p.title}</h1>
      <div className="body">{p.body}</div>
      <div className="spacer" />
      <div className="actions">
        <button className="btn gold" onClick={share}>مشاركة</button>
        <Link className="btn ghost" to="/awareness">كل مواد التوعية</Link>
      </div>
    </article>
  )
}
