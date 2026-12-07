import React from 'react'
import { Link } from 'react-router-dom'
import { supabase, configured, fmtDate, POST_CATEGORIES } from '../lib.js'
import SEED_POSTS from '../seedPosts.json'

// تظهر هذه المواد للزوار إلى أن ينشر المدير موادّ من لوحة الإدارة
export const FALLBACK_POSTS = [...SEED_POSTS].reverse().map((p, i) => ({ ...p, id: `seed-${SEED_POSTS.length - 1 - i}`, image_url: null, created_at: new Date().toISOString() }))

export function usePosts(limit) {
  const [posts, setPosts] = React.useState([])
  const [loading, setLoading] = React.useState(true)
  React.useEffect(() => {
    if (!configured) { setLoading(false); return }
    let q = supabase.from('posts').select('id,title,body,category,image_url,created_at').eq('published', true).order('created_at', { ascending: false })
    if (limit) q = q.limit(limit)
    q.then(({ data, error }) => {
      const list = data && data.length ? data : (error || !data || !data.length ? FALLBACK_POSTS : [])
      setPosts(limit ? list.slice(0, limit) : list)
      setLoading(false)
    })
  }, [limit])
  return { posts, loading }
}

export function PostGrid({ posts }) {
  return (
    <div className="grid">
      {posts.map((p) => (
        <Link key={p.id} to={`/awareness/${p.id}`} className="post-card">
          {p.image_url && <img src={p.image_url} alt="" loading="lazy" />}
          <div className="in">
            <span className="cat">{p.category}</span>
            <h3>{p.title}</h3>
            <p>{String(p.body || '').slice(0, 110)}{(p.body || '').length > 110 ? '…' : ''}</p>
            <small className="muted">{fmtDate(p.created_at)}</small>
          </div>
        </Link>
      ))}
    </div>
  )
}

export default function Awareness() {
  const { posts, loading } = usePosts()
  const [cat, setCat] = React.useState('الكل')
  const shown = cat === 'الكل' ? posts : posts.filter((p) => p.category === cat)
  return (
    <>
      <h1 className="page-title">التوعية</h1>
      <p className="lead">مواد توعوية تنشرها المنظمة لأهل المنطقة — شاركها مع غيرك.</p>
      <div className="tabs">
        {['الكل', ...POST_CATEGORIES].map((c) => (
          <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      {loading ? <p className="muted">جارِ التحميل…</p> : shown.length ? <PostGrid posts={shown} /> : <p className="muted">لا توجد مواد في هذا القسم بعد.</p>}
    </>
  )
}
