import React from 'react'
import { Link } from 'react-router-dom'
import { ORG } from '../lib.js'

export default function About() {
  return (
    <div className="article">
      <img src="/logo.png" alt="" style={{ width: 120, display: 'block', margin: '0 auto 10px' }} />
      <h1 className="center">{ORG.name}</h1>
      <div className="body">
{`منظمة خيرية مجتمعية تعمل في منطقة دوبا، هدفها:

• نشر الوعي الصحي والمجتمعي بين الأسر.
• مساندة الأسر المحتاجة بالغذاء والعلاج والتعليم وترميم المساكن.
• تنظيم جهود المتطوعين وأصحاب المهارات من أبناء المنطقة.
• العمل بشفافية، وإيصال كل مساعدة لمستحقها.`}
      </div>
      <div className="spacer" />
      <p>للتواصل: <a href={`mailto:${ORG.email}`}>{ORG.email}</a></p>
      <div className="actions">
        <Link to="/join" className="btn">انضم إلينا</Link>
        <Link to="/request" className="btn gold">اطلب خدمة</Link>
      </div>
    </div>
  )
}
