
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from './api';
import loginBackground from './assets/loginbac.png';
import eyeIcon from './assets/elements.png';
import groupLogo from './assets/Group.png';
import './Login.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();

    setBusy(true);
    setError('');

    try {
      // Send actual input values to API
      const payload = {
        email: email.trim(),
        password: password
      };

      console.log('Login Payload:', payload);

      await login(payload.email, payload.password);

      navigate('/');
    } catch (err) {
      setError(err.message || 'Invalid login credentials');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main
      className="login-page"
      style={{ backgroundImage: `url(${loginBackground})` }}
    >
      <div className="login-layout">

        {/* Left side heading */}
        <section className="login-welcome">
          <h1>
            Welcome to the
            <br />
            Crowd Management System
          </h1>
        </section>

        {/* Right side login card */}
        <section className="login-card">

          {/* Teal logo header */}
          <div className="login-card-header">
            <div className="brand-logo">
              <img
                src={groupLogo}
                alt="Kloudspot Logo"
                className="brand-symbol"
              />
              <span>kloudspot</span>
            </div>
          </div>

          {/* Login form */}
          <div className="login-card-body">
            <form onSubmit={submit}>

              {/* Login ID */}
              <div className="login-field">
                <label htmlFor="loginId">Log In *</label>
                <input
                  id="loginId"
                  type="text"
                  placeholder="Enter your login ID"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>

              {/* Password */}
              <div className="login-field">
                <label htmlFor="password">Password *</label>

                <div className="password-wrapper">
                  <input
                    id="password"
                    type={show ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShow(!show)}
                    aria-label={show ? 'Hide password' : 'Show password'}
                  >
                    <img
                      src={eyeIcon}
                      alt=""
                      className="eye-icon"
                    />
                  </button>
                </div>
              </div>

              {/* Error message */}
              {error && (
                <p className="login-error" role="alert">
                  {error}
                </p>
              )}

              {/* Login button */}
              <button
                type="submit"
                className="login-submit"
                disabled={busy}
              >
                {busy ? 'Logging in...' : 'Login'}
              </button>

            </form>
          </div>
        </section>

      </div>
    </main>
  );
}
