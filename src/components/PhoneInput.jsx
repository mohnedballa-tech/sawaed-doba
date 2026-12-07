import React from 'react'

export const COUNTRIES = [
  { code: '249', name: 'السودان' },
  { code: '966', name: 'السعودية' },
  { code: '971', name: 'الإمارات' },
  { code: '974', name: 'قطر' },
  { code: '965', name: 'الكويت' },
  { code: '968', name: 'عُمان' },
  { code: '973', name: 'البحرين' },
  { code: '20', name: 'مصر' },
]

// يحوّل المفتاح والرقم المحلي إلى صيغة دولية موحّدة: +9665xxxxxxxx
export function toIntl(code, local) {
  let d = String(local || '').replace(/\D/g, '')
  if (d.startsWith('00')) return '+' + d.slice(2)
  if (d.startsWith(code) && d.length > code.length + 7) return '+' + d
  d = d.replace(/^0+/, '')
  return d ? `+${code}${d}` : ''
}

export function validPhone(intl) {
  const d = String(intl || '').replace(/\D/g, '')
  return d.length >= 10 && d.length <= 15
}

export default function PhoneInput({ value, onChange, required }) {
  const [code, setCode] = React.useState('249')
  const [local, setLocal] = React.useState('')
  React.useEffect(() => { if (!value) setLocal('') }, [value])
  const upd = (c, l) => { setCode(c); setLocal(l); onChange(toIntl(c, l)) }
  return (
    <div style={{ display: 'flex', gap: 6, direction: 'ltr' }}>
      <select className="input" style={{ width: 'auto', flex: 'none' }} value={code} onChange={(e) => upd(e.target.value, local)} aria-label="مفتاح الدولة">
        {COUNTRIES.map((c) => <option key={c.code} value={c.code}>+{c.code} {c.name}</option>)}
      </select>
      <input className="input" inputMode="tel" value={local} required={required} onChange={(e) => upd(code, e.target.value)} placeholder="رقم الهاتف" />
    </div>
  )
}
