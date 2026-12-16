import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from './api';
import loginBackground from './assets/loginbac.png';
import eyeIcon from './assets/elements.png';
import groupLogo from './assets/Group.png';
import './Login.css';

// Works with axios errors, fetch errors and plain Error objects
function readError(err) {
  const d = err?.response?.data ?? err?.data ?? err?.body ?? {};
  const text = [d.code, d.errorCode, d.error, d.message, err?.code, err?.message]
    .filter(v => typeof v === 'string')
    .join(' ')
    .toLowerCase();

  const idWrong = /login.?id|user.?name|user.?not|no.?user|account.?not|email|invalid_user/.test(text);
  const passWrong = /password|wrong.?pass|incorrect.?pass/.test(text);

  if (idWrong && !passWrong) return { field: 'id', message: 'Invalid Login ID. Please check your Login ID.' };
  if (passWrong && !idWrong) return { field: 'password', message: 'Wrong password. Please try again.' };
  if (idWrong && passWrong) return { field: 'both', message: 'Invalid Login ID or password.' };
  return { field: 'both', message: 'Login failed. Please try again.' };
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState(null); // { field, message }
  const [busy, setBusy] = useState(false);

  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    try {
      await login(email.trim(), password);
      navigate('/');
    } catch (err) {
      console.log('Login error:', err); // check this in DevTools to see what your API returns
      setError(readError(err));
    } finally {
      setBusy(false);
    }
  }

  const idError = error && (error.field === 'id' || error.field === 'both');
  const passError = error && (error.field === 'password' || error.field === 'both');

  return (
    <main className="login-page" style={{ backgroundImage: `url(${loginBackground})` }}>
      <div className="login-layout">
        <section className="login-welcome">
          <h1>
            Welcome to the
            <br />
            Crowd Management System
          </h1>
        </section>

        <section className="login-card">
          <div className="login-card-header">
            <div className="brand-logo">
              <img src={groupLogo} alt="Kloudspot Logo" className="brand-symbol" />
              <span>kloudspot</span>
            </div>
          </div>

          <div className="login-card-body">
            <form onSubmit={submit}>
              {/* Login ID */}
              <div className={`login-field${error?.field === 'id' ? ' invalid' : ''}`}>
                <label htmlFor="loginId">Log In *</label>
                <input
                  id="loginId"
                  type="text"
                  placeholder="Enter your login ID"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null); }}
                  autoComplete="username"
                  required
                />
                {error?.field === 'id' && <p className="field-error" role="alert">{error.message}</p>}
              </div>

              {/* Password */}
              <div className={`login-field${error?.field === 'password' ? ' invalid' : ''}`}>
                <label htmlFor="password">Password *</label>
                <div className="password-wrapper">
                  <input
                    id="password"
                    type={show ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(null); }}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShow(!show)}
                    aria-label={show ? 'Hide password' : 'Show password'}
                  >
                    <img src={eyeIcon} alt="" className="eye-icon" />
                  </button>
                </div>
                {error?.field === 'password' && <p className="field-error" role="alert">{error.message}</p>}
              </div>

              {/* Generic message when the server doesn't say which field is wrong */}
              {error?.field === 'both' && (
                <p className="login-error" role="alert">{error.message}</p>
              )}

              <button type="submit" className="login-submit" disabled={busy}>
                {busy ? 'Logging in...' : 'Login'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}