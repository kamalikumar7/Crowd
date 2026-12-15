// CHECK AGAINST SWAGGER: token field, request body and response shapes are assumptions.
export const getToken = () => localStorage.getItem('token')
export const logout = () => { localStorage.removeItem('token'); location.assign('/login') }

export async function post(path, body, retries = 2) {
  const res = await fetch(`/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(getToken() && { Authorization: `Bearer ${getToken()}` }) },
    body: JSON.stringify(body)
  })
  if ([502, 503, 504].includes(res.status) && retries > 0) {
    await new Promise(r => setTimeout(r, 2000))
    return post(path, body, retries - 1)
  }
  if (res.status === 401 && path !== '/auth/login') logout()
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`)
  return data
}

export async function login(email, password) {
  const data = await post('/auth/login', { email, password })
  const token = data.token || data.accessToken
  if (!token) throw new Error('No token in response. Check the field name in Swagger.')
  localStorage.setItem('token', token)
}

export async function getSites() {
  const res = await fetch('/api/sites', { headers: { Authorization: `Bearer ${getToken()}` } })
  if (res.status === 401) logout()
  if (!res.ok) throw new Error(`Could not load sites (${res.status})`)
  return res.json()
}

export const siteId = () => localStorage.getItem('siteId') || import.meta.env.VITE_SITE_ID
export const timeZone = () => localStorage.getItem('timeZone') || 'Asia/Kolkata'

export function selectSite(site) {
  localStorage.setItem('siteId', site.siteId)
  localStorage.setItem('timeZone', site.timezone)
}

// Midnight in the selected site's timezone
function startOfToday(now) {
  const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: timeZone(), hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .format(now).split(':').map(Number)
  return now - (h * 3600 + m * 60 + s) * 1000 - (now % 1000)
}

export function todayRange() {
  const now = Date.now()
  return { siteId: siteId(), fromUtc: startOfToday(now), toUtc: now }
}

// Yesterday up to the same time of day, for a fair comparison
export function yesterdayRange() {
  const { fromUtc, toUtc } = todayRange()
  return { siteId: siteId(), fromUtc: fromUtc - 86400000, toUtc: toUtc - 86400000 }
}
