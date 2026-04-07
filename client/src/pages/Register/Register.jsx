import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import './Register.css';

import { clearAuthError, registerUser } from '../../store/authSlice';
import { showToast } from '../../store/notificationSlice';

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((s) => s.auth);

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [touched, setTouched] = useState({});

  useEffect(() => {
    // Remove auto-navigation for registration - user must login separately
  }, []);

  useEffect(() => {
    if (error) {
      dispatch(showToast({ variant: 'error', title: 'Registration failed', message: error }));
    }
  }, [dispatch, error]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const validate = () => {
    const errs = {};
    if (!form.username.trim()) errs.username = 'Username is required';
    if (!form.email.trim()) errs.email = 'Email is required';
    if (!form.password) errs.password = 'Password is required';
    if (!form.confirm) errs.confirm = 'Please confirm password';
    if (form.password !== form.confirm) errs.confirm = 'Passwords do not match';
    return errs;
  };

  const errs = validate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setTouched({ username: true, email: true, password: true, confirm: true });
    dispatch(clearAuthError());
    if (Object.keys(errs).length) return;

    const action = await dispatch(
      registerUser({ username: form.username, email: form.email, password: form.password })
    );

    if (action.meta.requestStatus === 'fulfilled') {
      dispatch(showToast({ 
        variant: 'success', 
        title: 'Account created successfully', 
        message: 'Please login with your credentials' 
      }));
      navigate('/login');
    }
  };

  return (
    <div className="authShell">
      <div className="authCard surface">
        <h1 className='register'> Create account</h1>
        <p className="authSubtitle">Start chatting and collaborating in real-time.</p>

        <form onSubmit={onSubmit} className="authForm">
          <label className="field">
            <span>Username</span>
            <input
              className="input"
              value={form.username}
              onChange={(e) => set('username', e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, username: true }))}
              type="text"
              placeholder="yourname"
            />
            {touched.username && errs.username ? <span className="err">{errs.username}</span> : null}
          </label>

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

          <label className="field">
            <span>Confirm Password</span>
            <input
              className="input"
              value={form.confirm}
              onChange={(e) => set('confirm', e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, confirm: true }))}
              type="password"
              placeholder="••••••"
            />
            {touched.confirm && errs.confirm ? <span className="err">{errs.confirm}</span> : null}
          </label>

          <button className="btn" type="submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <div className="authFoot">
          <span>Already have an account?</span>
          <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
