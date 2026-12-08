import { useState } from 'react';
import { api } from './api.js';

export default function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const data = await api(`/auth/${mode}`, { method: 'POST', body: form });
      onAuth(data);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="auth" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Sign in' : 'Create your account'}</h2>
      {mode === 'register' && <input placeholder="Your name" value={form.name} onChange={set('name')} />}
      <input type="email" placeholder="Email" value={form.email} onChange={set('email')} />
      <input type="password" placeholder="Password (6+ characters)" value={form.password} onChange={set('password')} />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="add" type="submit">{mode === 'login' ? 'Sign in' : 'Create account'}</button>
      <button type="button" className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'New here? Create an account' : 'Have an account? Sign in'}
      </button>
    </form>
  );
}
