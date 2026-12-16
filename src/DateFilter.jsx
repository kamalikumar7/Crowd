import { createContext, useContext, useRef, useState } from 'react'
import { timeZone, todayRange } from './api'
import dateIcon from './assets/date.png'

const DAY = 864e5

// "YYYY-MM-DD" for today in the site's time zone
export const todayStr = () => new Date().toLocaleDateString('en-CA', { timeZone: timeZone() })
const prettyDate = s => new Date(`${s}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

const shiftValue = (v, days) => {
  if (typeof v === 'number') return v + days * (v < 1e12 ? DAY / 1000 : DAY)
  const t = typeof v === 'string' ? Date.parse(v) : NaN
  return Number.isNaN(t) ? v : new Date(t + days * DAY).toISOString()
}

// Same shape as todayRange(), moved to the selected date (extraDays = -1 for the day before)
export const rangeFor = (date, extraDays = 0) => {
  const shift = Math.round((Date.parse(date) - Date.parse(todayStr())) / DAY) + extraDays
  return Object.fromEntries(Object.entries(todayRange()).map(([k, v]) => [k, shiftValue(v, shift)]))
}

// Shared date, so Overview and Crowd Entries show the same day
const DateCtx = createContext(null)
export const useDate = () => useContext(DateCtx)

export function DateProvider({ children }) {
  const [date, setDate] = useState(todayStr())
  return <DateCtx.Provider value={{ date, setDate }}>{children}</DateCtx.Provider>
}

const box = {
  position: 'relative', display: 'flex', alignItems: 'center', gap: 8, width: 200, height: 40,
  padding: '0 14px', border: '1px solid #ddd', borderRadius: 4, background: '#fff',
  fontFamily: "'IBM Plex Sans',sans-serif", fontSize: 16, cursor: 'pointer', userSelect: 'none', boxSizing: 'border-box'
}
const hidden = { position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, pointerEvents: 'none' }

export default function DateFilter({ onChange }) {
  const { date, setDate } = useDate()
  const ref = useRef(null)
  const today = todayStr()
  const open = () => ref.current?.showPicker?.()

  return (
    <div style={box} role="button" tabIndex={0} onClick={open}
      onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && open()}>
      <img src={dateIcon} alt="" style={{ width: 18, height: 18, objectFit: 'contain' }} />
      {date === today ? 'Today' : prettyDate(date)}
      <input ref={ref} type="date" value={date} max={today} tabIndex={-1} style={hidden}
        onChange={e => {
          if (!e.target.value) return
          onChange?.()               // optional, e.g. reset the page number
          setDate(e.target.value)
        }} />
    </div>
  )
}