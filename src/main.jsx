import React from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Routes, Route, NavLink, Link, useLocation } from 'react-router-dom'
import '@fontsource/cairo/arabic-400.css'
import '@fontsource/cairo/arabic-600.css'
import '@fontsource/cairo/arabic-700.css'
import '@fontsource/cairo/arabic-800.css'
import '@fontsource/cairo/latin-400.css'
import '@fontsource/cairo/latin-700.css'
import './styles.css'
import { ORG, configured } from './lib.js'
import Home from './pages/Home.jsx'
import Awareness from './pages/Awareness.jsx'
import Post from './pages/Post.jsx'
import Join from './pages/Join.jsx'
import MyCard from './pages/MyCard.jsx'
import Verify from './pages/Verify.jsx'
import RequestService from './pages/RequestService.jsx'
import Admin from './pages/Admin.jsx'
import About from './pages/About.jsx'

function Shell({ children }) {
  const [open, setOpen] = React.useState(false)
  const loc = useLocation()
  React.useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <Link to="/" className="brand">
            <img src="/logo.png" alt="" />
            <span><b>{ORG.short}</b><small>للبناء الخيرية</small></span>
          </Link>
          <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="القائمة">☰</button>
          <nav className={`nav ${open ? 'open' : ''}`}>
            <NavLink to="/" end>الرئيسية</NavLink>
            <NavLink to="/awareness">التوعية</NavLink>
            <NavLink to="/request">اطلب خدمة</NavLink>
            <NavLink to="/join">العضوية والتطوع</NavLink>
            <NavLink to="/about">عن المنظمة</NavLink>
            <NavLink to="/admin">الإدارة</NavLink>
          </nav>
        </div>
      </header>
      <main>
        {!configured && <div className="note err">لم يُربط التطبيق بقاعدة البيانات بعد.</div>}
        {children}
      </main>
      <footer>
        {ORG.name} · <a href={`mailto:${ORG.email}`}>{ORG.email}</a>
      </footer>
    </>
  )
}

function App() {
  return (
    <HashRouter>
      <Shell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/awareness" element={<Awareness />} />
          <Route path="/awareness/:id" element={<Post />} />
          <Route path="/join" element={<Join />} />
          <Route path="/card/:token" element={<MyCard />} />
          <Route path="/verify/:no" element={<Verify />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/request" element={<RequestService />} />
          <Route path="/about" element={<About />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Shell>
    </HashRouter>
  )
}

createRoot(document.getElementById('root')).render(<App />)
