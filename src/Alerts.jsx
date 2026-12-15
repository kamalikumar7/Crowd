import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { io } from 'socket.io-client'
import { getToken, siteId, timeZone } from './api'
import './alerts.css'

const useSample = import.meta.env.VITE_SAMPLE_DATA === 'true'
// Design preview only
const sampleAlerts = [['Ahmad', 'A', 'high'], ['Mathew', 'b', 'medium'], ['Rony', 'b', 'high'], ['Rony', 'b', 'low'], ['Rony', 'b', 'low'], ['Rony', 'b', 'high']]
  .map(([personName, z, severity]) => ({ personName, actionType: 'entry', zoneName: `Zone ${z}`, severity, ts: '2025-03-03T10:12:00' }))

// Check these field names against a real event in the Console
function read(a) {
  const action = a.actionType || a.direction || ''
  const verb = /exit/i.test(action) ? 'Exited' : /ent/i.test(action) ? 'Entered' : action
  const when = new Date(a.ts || a.timestamp || a.utc || a.receivedAt)
  const valid = !Number.isNaN(when.getTime())
  return {
    title: [a.personName || a.name || 'Visitor', verb].filter(Boolean).join(' '),
    zone: a.zoneName || a.zone || 'Unknown zone',
    severity: String(a.severity || 'low').toLowerCase(),
    date: valid ? when.toLocaleDateString('en-US', { month: 'long', day: '2-digit', year: 'numeric', timeZone: timeZone() }).replace(',', '') : '',
    time: valid ? when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: timeZone() }) : ''
  }
}

export default function Alerts({ icon }) {
  const [open, setOpen] = useState(false)
  const [alerts, setAlerts] = useState([])

  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL, { auth: { token: getToken() } })
    socket.onAny((event, payload) => {
      if (!/alert/i.test(event) || !payload) return
      if (payload.siteId && payload.siteId !== siteId()) return
      setAlerts(list => [{ receivedAt: Date.now(), ...payload }, ...list].slice(0, 50))
    })
    return () => socket.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = e => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const preview = useSample && !alerts.length
  const shown = preview ? sampleAlerts : alerts

  return (<>
    <button type="button" className="bell-button" aria-label="Open alerts" aria-expanded={open} onClick={() => setOpen(true)}>
      <img src={icon} alt="" />
    </button>
    {open && createPortal(
      <div className="alerts-overlay" onClick={() => setOpen(false)}>
        <aside className="alerts-drawer" role="dialog" aria-label="Alerts" onClick={e => e.stopPropagation()}>
          <div className="alerts-head">
            <h2>Alerts {preview && <span className="alerts-sample">Sample data</span>}</h2>
            <button type="button" aria-label="Close alerts" onClick={() => setOpen(false)}>✕</button>
          </div>
          {!shown.length && <p className="alerts-empty">No alerts yet.</p>}
          {shown.map((alert, i) => {
            const a = read(alert)
            return (
              <article key={i} className={i === 0 ? 'alert-card latest' : 'alert-card'}>
                <div className="alert-when">{a.date} <b>{a.time}</b></div>
                <h3>{a.title}</h3>
                <div className="alert-foot">
                  <span>
                    <svg width="14" height="16" viewBox="0 0 14 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
                      <path d="M7 12.500C3.500 9.500 2 7.500 2 5.500a5 5 0 0 1 10 0c0 2-1.500 4-5 7zM3 15h8" /><circle cx="7" cy="5.500" r="1.700" />
                    </svg>
                    {a.zone}
                  </span>
                  <em className={`level ${a.severity}`}>{a.severity}</em>
                </div>
              </article>
            )
          })}
        </aside>
      </div>,
      document.body
    )}
  </>)
}
