import { useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { ResponsiveContainer, AreaChart, Area, CartesianGrid, ReferenceLine, PieChart, Pie, Cell, XAxis, YAxis, Tooltip } from 'recharts'
import { post, getToken, siteId, timeZone } from './api'
import DateFilter, { useDate, todayStr, rangeFor } from './DateFilter'
import greenArrow from './assets/hart-arrow-green.png'
import redArrow from './assets/arrowred .png'
import './Dashboard.css'

const list = d => d?.buckets || []
const time = r => new Date(r.utc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: timeZone() })
const colors = { male: '#8ab0b0', female: '#bddfdf' }
const emptyHours = Array.from({ length: 11 }, (_, i) => ({ time: `${i + 8}:00` }))

/* ---------- sample data (design preview only) ---------- */
const useSample = import.meta.env.VITE_SAMPLE_DATA === 'true'
const sample = Array.from({ length: 31 }, (_, i) => {
  const m = 480 + i * 20
  return {
    time: `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`,
    occupancy: i <= 25 ? Math.round(152 + i * 1.6 + 5 * Math.sin(i / 2)) : null,
    male: Math.round(175 + i * 1.3 + 5 * Math.sin(i / 3)),
    female: Math.round(135 + i * 0.8 + 3 * Math.sin(i / 3))
  }
})

const LiveTag = ({ viewBox: { x } }) => (
  <g>
    <rect x={x - 9} y={0} width={18} height={34} rx={3} fill="#a83028" />
    <text transform={`translate(${x + 3},17) rotate(-90)`} textAnchor="middle" fill="#fff" fontSize={9} fontWeight={600}>LIVE</text>
  </g>
)

function Chart({ title, data, lines, height, live, yTicks }) {
  const has = data.length > 0
  const points = has ? data : emptyHours
  const top = yTicks.at(-1)
  const fits = data.every(d => lines.every(([key]) => (d[key] || 0) <= top))
  const last = data.filter(d => d[lines[0][0]] != null).at(-1)
  const hourly = points.filter(d => d.time.endsWith(':00')).map(d => d.time)
  return (
    <section className="dashboard-panel">
      <div className="chart-head">
        <h3>{title}</h3>
        <div className="keys">{lines.map(([key, color]) => <span key={key}><i style={{ background: color }} />{key}</span>)}</div>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={points} margin={{ top: 36, right: 8, bottom: 24 }}>
          <defs>
            {lines.map(([key, color]) => (
              <linearGradient key={key} id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.2} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="#ececec" strokeDasharray="6 6" />
          <XAxis dataKey="time" ticks={hourly.length > 1 ? hourly : undefined} tickLine={false} tickMargin={14} axisLine={{ stroke: '#e3e3e3' }} label={{ value: 'Time', position: 'bottom', offset: 14 }} />
          <YAxis tickLine={false} tickMargin={12} axisLine={{ stroke: '#e3e3e3' }} allowDecimals={false}
            {...(fits ? { domain: [yTicks[0] === 50 ? 30 : 0, top], ticks: yTicks, allowDataOverflow: false } : { domain: [0, 'auto'] })}
            label={{ value: 'Count', angle: -90, position: 'insideLeft' }} />
          {has && <Tooltip />}
          {lines.map(([key, color]) => <Area key={key} type="linear" dataKey={key} stroke={color} strokeWidth={2} fill={`url(#fill-${key})`} fillOpacity={1} dot={false} />)}
          {live && last && <ReferenceLine x={last.time} stroke="#a83028" strokeWidth={2} strokeDasharray="4 4" label={LiveTag} />}
        </AreaChart>
      </ResponsiveContainer>
    </section>
  )
}

function Person({ female, color }) {
  return (
    <svg width="18" height="42" viewBox="0 0 18 42" fill={color} aria-hidden="true">
      <circle cx="9" cy="4.5" r="4.2" />
      {female
        ? <path d="M5 10h8q2 0 2.500 2l2 11h-3l-1-7 2 13h-4v12h-2V29H8.500v12h-2V29h-4l2-13-1 7h-3l2-11q.5-2 2.500-2z" />
        : <path d="M4 10h10q3 0 3 3v13h-3V16h-.5v25h-3.800V27h-1.400v14H4.500V16H4v10H1V13q0-3 3-3z" />}
    </svg>
  )
}

function GenderPie({ rows }) {
  const sum = key => rows.reduce((t, r) => t + (r[key] || 0), 0)
  const total = sum('male') + sum('female')
  const male = total ? Math.round(sum('male') / total * 100) : 0
  const female = total ? 100 - male : 0
  const data = total ? [{ name: 'male', value: sum('male') }, { name: 'female', value: sum('female') }] : [{ name: 'empty', value: 1 }]

  return (
    <section className="dashboard-panel">
      <h3>Chart of Demographics</h3>
      <div className="donut">
        <PieChart width={200} height={200}>
          <Pie data={data} dataKey="value" cx="50%" cy="50%" innerRadius={72} outerRadius={97} startAngle={107} endAngle={467}
            paddingAngle={total ? 6 : 0} cornerRadius={8} stroke="none">
            {data.map(d => <Cell key={d.name} fill={colors[d.name] || '#e8eeee'} />)}
          </Pie>
        </PieChart>
        <div className="donut-center">Total Crowd<b>{total ? '100%' : '0%'}</b></div>
      </div>
      {[['male', male, 'Males'], ['female', female, 'Females']].map(([key, value, label]) => (
        <p className="gender" key={key}><Person female={key === 'female'} color={colors[key]} /><span><b>{value}%</b> {label}</span></p>
      ))}
    </section>
  )
}

/* ---------- comparison text + arrow ---------- */
// More than before = green arrow, Less than before = red arrow
function Change({ now, before, when }) {
  if (now == null || before == null) return <small>Comparison not available</small>
  if (!before) return <small>No data for {when}</small>
  const percent = Math.round((now - before) / before * 100)
  if (!percent) return <small>Same as {when}</small>
  const up = percent > 0
  return (
    <small className={up ? 'up' : 'down'}>
      <img className="trend-arrow" src={up ? greenArrow : redArrow} alt={up ? 'Increase' : 'Decrease'} />
      {Math.abs(percent)}% {up ? 'More' : 'Less'} than {when}
    </small>
  )
}

const minutes = value => {
  if (value == null) return '–'
  const secs = Math.round(value * 60)
  return `${String(Math.floor(secs / 60)).padStart(2, '0')}min ${String(secs % 60).padStart(2, '0')}sec`
}

function Metric({ label, now, before, text, when }) {
  return (
    <div className="metric">
      <h3>{label}</h3>
      <b>{text ?? now?.toLocaleString() ?? '–'}</b>
      <Change now={now} before={before} when={when} />
    </div>
  )
}

export default function Dashboard() {
  const { date } = useDate()                    // shared with Crowd Entries
  const [today, setToday] = useState({})        // data for the selected date
  const [previous, setPrevious] = useState({})  // data for the day before it
  const [live, setLive] = useState(null)
  const [error, setError] = useState('')

  const isToday = date === todayStr()
  const when = isToday ? 'yesterday' : 'previous day'

  useEffect(() => {
    let cancelled = false
    setToday({})
    setPrevious({})
    setError('')

    const load = (name, range, save) => post(`/analytics/${name}`, range)
      .then(result => { if (!cancelled) save(current => ({ ...current, [name]: result })) })
      .catch(err => { if (!cancelled) setError(`${name}: ${err.message}`) })

    const names = ['dwell', 'footfall', 'occupancy', 'demographics']
    // Selected date first, the day before it (for the comparison) afterwards
    Promise.all(names.map(n => load(n, rangeFor(date), setToday))).then(() => {
      if (!cancelled) names.slice(0, 3).forEach(n => load(n, rangeFor(date, -1), setPrevious))
    })
    return () => { cancelled = true }
  }, [date])

  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL, { auth: { token: getToken() } })
    socket.onAny((event, payload) => {
      if (payload?.siteId && payload.siteId !== siteId()) return
      if (/occupancy/i.test(event)) setLive(payload?.siteOccupancy ?? payload?.occupancy)
    })
    return () => socket.disconnect()
  }, [])

  const occupancy = list(today.occupancy).map(r => ({ time: time(r), occupancy: r.avg }))
  const demo = list(today.demographics).map(r => ({ time: time(r), male: r.male, female: r.female }))
  const noVisitors = !demo.some(d => d.male || d.female) && !occupancy.some(d => d.occupancy)
  const preview = useSample && noVisitors

  return (
    <div className="dashboard">
      <div className="dashboard-title">
        <h1>Overview {preview && <span className="sample-tag">Sample data</span>}</h1>
        <DateFilter />
      </div>
      {error && <p className="dashboard-error" role="alert">{error}</p>}

      <h2>Occupancy</h2>
      <div className="cards">
        <section className="dashboard-panel pair">
          <Metric label="Live Occupancy" when={when}
            now={(isToday ? live : null) ?? list(today.occupancy).at(-1)?.avg}
            before={list(previous.occupancy).at(-1)?.avg} />
          <Metric label={isToday ? 'Today’s Footfall' : 'Footfall'} when={when}
            now={today.footfall?.footfall} before={previous.footfall?.footfall} />
        </section>
        <section className="dashboard-panel">
          <Metric label="Avg Dwell Time" when={when}
            now={today.dwell?.avgDwellMinutes} before={previous.dwell?.avgDwellMinutes}
            text={minutes(today.dwell?.avgDwellMinutes)} />
        </section>
      </div>

      <Chart title="Overall Occupancy" data={preview ? sample : occupancy} lines={[['occupancy', '#5f9b9a']]} height={300} yTicks={[50, 100, 150, 200, 250]} live={isToday} />

      <h2>Demographics</h2>
      <div className="demo">
        <GenderPie rows={preview ? [{ male: 55, female: 45 }] : list(today.demographics)} />
        <Chart title="Demographics Analysis" data={preview ? sample : demo} lines={Object.entries(colors)} height={390} yTicks={[0, 50, 100, 150, 200, 250, 330]} />
      </div>
    </div>
  )
}