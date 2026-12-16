import { useEffect, useState } from 'react'
import { post, timeZone } from './api'
import DateFilter, { useDate, todayStr, rangeFor } from './DateFilter'
import './Entries.css'

const PAGE_SIZE = 11
const useSample = import.meta.env.VITE_SAMPLE_DATA === 'true'
// Design preview only: names from the Figma screen
const sampleRows = ['Alice Johnson', 'Brian Smith', 'Catherine Lee', 'David Brown', 'Eva White', 'Frank Green', 'Grace Taylor', 'Henry Wilson', 'Isabella Martinez', 'Jack Thompson', 'Katherine Anderson']
  .map((name, i) => ({
    name,
    gender: i % 2 ? 'male' : 'female',
    entry: i < 3 ? ['11:05 AM', '11:03 AM', '11:00 AM'][i] : '10:50 AM',
    exit: i < 3 ? null : '11:10 AM',
    dwell: i < 3 ? null : 20
  }))

const clock = v => {
  if (!v) return '--'
  const date = new Date(v)
  return Number.isNaN(date.getTime()) ? v : date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: timeZone() })
}
const duration = m => m == null ? '--' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`

// Check these field names against the entry-exit response in Swagger
const toRow = r => ({
  name: r.personName || r.name || 'Unknown',
  gender: r.gender,
  photo: r.avatarUrl,
  entry: r.entryUtc || r.entryTime,
  exit: r.exitUtc || r.exitTime,
  dwell: r.dwellMinutes ?? r.dwellTime
})

function pageList(page, last) {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1)
  if (page <= 4) return [1, 2, 3, 4, 5, '…', last]                       // page 4 → 1 2 3 4 5 … 378
  if (page >= last - 3) return [1, '…', last - 4, last - 3, last - 2, last - 1, last]
  return [1, '…', page - 1, page, page + 1, '…', last]                   // page 10 → 1 … 9 10 11 … 378
}

export default function Entries() {
  const { date } = useDate()                 // shared with Overview
  const isToday = date === todayStr()
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState(null)     // null only before the very first response
  const [loading, setLoading] = useState(true)
  const [totalPages, setTotalPages] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    let stale = false
    setLoading(true)                         // keep the old rows on screen while loading
    setError('')
    post('/analytics/entry-exit', { ...rangeFor(date), pageNumber: page, pageSize: PAGE_SIZE })
      .then(d => {
        if (stale) return
        setRows((d.records || d.data || []).map(toRow))
        setTotalPages(d.totalPages || d.pagination?.totalPages || 0)
      })
      .catch(e => {
        if (stale) return
        setError(e.message)
        setRows([])
      })
      .finally(() => { if (!stale) setLoading(false) })
    return () => { stale = true }
  }, [page, date])

  const preview = useSample && rows?.length === 0 && page === 1
  const shown = preview ? sampleRows : rows || []
  const last = preview ? 5 : totalPages || (rows?.length === PAGE_SIZE ? page + 1 : page)

  return (
    <div className="entries">
      <div className="entries-title">
        <h1>Overview {preview && <span className="entries-sample">Sample data</span>}</h1>
        <DateFilter onChange={() => setPage(1)} />
      </div>
      {error && <p className="entries-error" role="alert">{error}</p>}

      <div className={`entries-table${loading && rows ? ' is-loading' : ''}`}>
        <table>
          <thead>
            <tr>{['Name', 'Sex', 'Entry', 'Exit', 'Dwell Time'].map(h => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i}>
                <td>
                  <div className="person-cell">
                    {r.photo ? <img className="photo" src={r.photo} alt="" /> : <span className="photo">{r.name[0]}</span>}
                    {r.name}
                  </div>
                </td>
                <td className="sex">{r.gender || '--'}</td>
                <td>{clock(r.entry)}</td>
                <td>{clock(r.exit)}</td>
                <td>{duration(r.dwell)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows
          ? <p>Loading…</p>
          : !loading && !shown.length && <p>No entries for {isToday ? 'today' : 'this date'}.</p>}
      </div>

      <nav className="entries-pages" aria-label="Pagination">
        <button aria-label="Previous page" disabled={page === 1 || loading} onClick={() => setPage(page - 1)}>‹</button>
        {pageList(page, last).map((n, i) => n === '…'
          ? <span key={`gap${i}`}>…</span>
          : <button key={n} className={n === page ? 'on' : ''} disabled={(preview && n !== 1) || loading} onClick={() => setPage(n)}>{n}</button>)}
        <button aria-label="Next page" disabled={preview || page >= last || loading} onClick={() => setPage(page + 1)}>›</button>
      </nav>
    </div>
  )
}