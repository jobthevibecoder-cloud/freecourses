import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Auth({ mode }) {
  const isReg = mode === 'register';
  const { setUser } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      setUser(await api.post(`/auth/${mode}`, f));
      nav('/dashboard');
    } catch (e2) { setErr(e2.message); }
  };

  return (
    <form className="auth" onSubmit={submit}>
      <h1>{isReg ? 'Create your account' : 'Welcome back'}</h1>
      {isReg && <input placeholder="Name" value={f.name} onChange={set('name')} required autoComplete="name" />}
      <input type="email" placeholder="Email" value={f.email} onChange={set('email')} required autoComplete="email" />
      <input type="password" placeholder="Password (8+ characters)" value={f.password} onChange={set('password')} required minLength={8}
        autoComplete={isReg ? 'new-password' : 'current-password'} />
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn">{isReg ? 'Start learning' : 'Log in'}</button>
      <p className="mute">{isReg ? <>Have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Sign up</Link></>}</p>
    </form>
  );
}