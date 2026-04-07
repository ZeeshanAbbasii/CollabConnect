import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import './Login.css';

import { clearAuthError, loginUser } from '../../store/authSlice';
import { showToast } from '../../store/notificationSlice';

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, token, user } = useSelector((s) => s.auth);

  const [form, setForm] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState({});

  useEffect(() => {
    // Only navigate if we have both token and user, and we're not currently loading
    if (token && user && !loading) {
      navigate('/dashboard');
    }
  }, [token, user, loading, navigate]);

  useEffect(() => {
    if (error) {
      dispatch(showToast({ variant: 'error', title: 'Login failed', message: error }));
    }
  }, [dispatch, error]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const validate = () => {
    const errs = {};
    if (!form.email.trim()) errs.email = 'Email is required';
    if (!form.password) errs.password = 'Password is required';
    return errs;
  };

  const errs = validate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    dispatch(clearAuthError());

    if (Object.keys(errs).length) return;

    const action = await dispatch(loginUser({ email: form.email, password: form.password }));
    if (action.meta.requestStatus === 'fulfilled') {
      dispatch(showToast({ variant: 'success', title: 'Welcome back', message: 'Logged in successfully' }));
      navigate('/dashboard');
    }
  };

  return (
    <div className="authShell">
      <div className="authCard surface">
        <h1 className='login'>Login</h1>
        <p className="authSubtitle">Sign in to continue collaborating.</p>

        <form onSubmit={onSubmit} className="authForm">
          <label className="field">
            <span>Email</span>
            <input
              className="input"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, email: true }))}
              type="email"
              placeholder="your@email.com"
            />
            {touched.email && errs.email ? <span className="err">{errs.email}</span> : null}
          </label>

          <label className="field">
            <span>Password</span>
            <input
              className="input"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, password: true }))}
              type="password"
              placeholder="••••••"
            />
            {touched.password && errs.password ? <span className="err">{errs.password}</span> : null}
          </label>

          <button className="btn" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Login'}
          </button>
        </form>

        <div className="authFoot">
          <span>Don't have an account?</span>
          <Link to="/register">Sign up</Link>
        </div>
      </div>
    </div>
  );
}
