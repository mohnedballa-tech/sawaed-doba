import React from 'react'
import { Link } from 'react-router-dom'
import { ORG } from '../lib.js'
import { usePosts, PostGrid } from './Awareness.jsx'

const tiles = [
  { to: '/awareness', ic: '📖', t: 'التوعية', d: 'نصائح صحية ومجتمعية وأخبار المنظمة' },
  { to: '/request', ic: '🤝', t: 'اطلب خدمة أو مساعدة', d: 'غذاء، علاج، تعليم، ترميم مسكن، مياه' },
  { to: '/join', ic: '🪪', t: 'انضم كعضو أو متطوع', d: 'قدّم طلبك واستلم بطاقة عضوية رقمية' },
  { to: '/verify', ic: '✅', t: 'التحقق من بطاقة', d: 'تأكّد من صلاحية بطاقة عضو برقمها' },
]

export default function Home() {
  const { posts } = usePosts(3)
  return (
    <>
      <section className="hero">
        <div>
          <h1>{ORG.name}</h1>
          <p>نعمل مع أهلنا في دوبا من أجل التوعية، ومساندة الأسر المحتاجة، وبناء مجتمع متكافل. سواعدنا معاً تبني.</p>
          <div className="actions" style={{ marginTop: 16 }}>
            <Link to="/request" className="btn gold">اطلب خدمة</Link>
            <Link to="/join" className="btn ghost" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.35)' }}>انضم إلينا</Link>
          </div>
        </div>
        <img src="/logo.png" alt="شعار المنظمة" />
      </section>

      <h2 className="section-title">خدماتنا</h2>
      <div className="grid">
        {tiles.map((x) => (
          <Link key={x.to} to={x.to} className="tile">
            <div className="ic">{x.ic}</div>
            <h3>{x.t}</h3>
            <p>{x.d}</p>
          </Link>
        ))}
      </div>

      <h2 className="section-title">أحدث مواد التوعية</h2>
      {posts.length ? <PostGrid posts={posts} /> : <p className="muted">ستُنشر مواد التوعية هنا قريباً.</p>}
      {posts.length > 0 && <p><Link to="/awareness">كل مواد التوعية ←</Link></p>}
    </>
  )
}
