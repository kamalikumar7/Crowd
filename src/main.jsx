import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, NavLink, Outlet } from 'react-router-dom'
import { getToken, logout, getSites, siteId, selectSite } from './api'
import { DateProvider } from './DateFilter'
import Login from './Login'
import Dashboard from './Dashboard'
import Entries from './Entries'
import Alerts from './Alerts'
import './styles.css'
import './Topbar.css'
import './Sidebar.css'
import logo from './assets/logo.png'
import vector from './assets/Vector.png'
import overviewIcon from './assets/overviewicon.png'
import crowdIcon from './assets/Layer .png'
import locationIcon from './assets/location.png'
import alertIcon from './assets/alert.png'

function Layout() {
  const [sites, setSites] = useState([])
  const [site, setSite] = useState(siteId())
  const [closed, setClosed] = useState(false)
  const [lang, setLang] = useState(localStorage.getItem('lang') || 'en')
  const [menu, setMenu] = useState(false)
  const menuRef = useRef(null)

  // Load the site list
  useEffect(() => {
    if (!getToken()) return
    getSites()
      .then(list => {
        const current = list.find(s => s.siteId === siteId()) || list[0]
        if (current) {
          selectSite(current)
          setSite(current.siteId)
        }
        setSites(list)
      })
      .catch(console.error)
  }, [])

  // Language: save it, set <html lang>, and flip direction for Arabic
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    localStorage.setItem('lang', lang)
  }, [lang])

  // Close the profile menu when clicking outside it
  useEffect(() => {
    const close = e => { if (!menuRef.current?.contains(e.target)) setMenu(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  function change(e) {
    const next = sites.find(s => s.siteId === e.target.value)
    if (next) {
      selectSite(next)
      setSite(next.siteId)
    }
  }

  // Keep this after all hooks
  if (!getToken()) return <Navigate to="/login" replace />

  return (
    <div className={`app ${closed ? 'closed' : ''}`}>
      {/* LEFT SIDEBAR */}
      <aside
        className="sidebar"
        style={{ backgroundImage: `url(${vector}), radial-gradient(130.14% 50% at 50% 50%, #0A5D5C 0%, #282829 100%)` }}
      >
        <div className="brand">
          <img src={logo} alt="Kloudspot" className="sidebar-logo" />
          <button className="menu-toggle" aria-label="Toggle menu" onClick={() => setClosed(!closed)}>☰</button>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/" end>
            <img src={overviewIcon} alt="" className="nav-icon" />
            <span>Overview</span>
          </NavLink>
          <NavLink to="/entries">
            <img src={crowdIcon} alt="" className="nav-icon" />
            <span>Crowd Entries</span>
          </NavLink>
        </nav>

        <button className="logout" onClick={logout}>
          <i>⏻</i>
          <span>Logout</span>
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <div className="content">
        <header className="tb">
          <span className="tb-title">Crowd Solutions</span>

          <div className="tb-site">
            <img src={locationIcon} alt="" />
            <select aria-label="Select location" value={site || ''} onChange={change}>
              {!sites.length && <option value={site || ''}>Select site</option>}
              {sites.map(s => <option key={s.siteId} value={s.siteId}>{s.name}</option>)}
            </select>
          </div>

          <div className="tb-tools">
            {/* Language switch */}
            <button className="tb-lang" aria-label="Switch language" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>
              <b className={lang === 'en' ? 'on' : ''}>En</b>
              <b className={lang === 'ar' ? 'on' : ''}>ع</b>
            </button>

            {/* Notifications */}
            <Alerts icon={alertIcon} />

            {/* Profile menu */}
            <div className="tb-profile" ref={menuRef}>
              <button className="tb-avatar" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>K</button>
              {menu && (
                <div className="tb-menu" role="menu">
                  <button role="menuitem" onClick={logout}>Logout</button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="main-content">
          <Outlet key={site} />
        </main>
      </div>
    </div>
  )
}

// APPLICATION ROUTES
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<DateProvider><Layout /></DateProvider>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/entries" element={<Entries />} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  </BrowserRouter>
)