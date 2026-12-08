import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import Auth from './Auth.jsx';

const load = () => JSON.parse(localStorage.getItem('tb-session') || 'null');

export default function App() {
  const [session, setSession] = useState(load);
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('General');
  const [editing, setEditing] = useState(null); // { id, title }
  const [error, setError] = useState('');

  const token = session?.token;
  const signOut = () => { localStorage.removeItem('tb-session'); setSession(null); setTasks([]); };
  const run = async (fn) => {
    try { setError(''); await fn(); } catch (e) { e.status === 401 ? signOut() : setError(e.message); }
  };

  const refresh = useCallback(() => run(async () => setTasks(await api('/tasks', { token }))), [token]);

  // initial load + real-time updates from other tabs/devices
  useEffect(() => {
    if (!token) return;
    refresh();
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?token=${token}`);
    ws.onmessage = refresh;
    return () => ws.close();
  }, [token, refresh]);

  if (!session) {
    return (
      <div className="app">
        <Header />
        <Auth onAuth={(s) => { localStorage.setItem('tb-session', JSON.stringify(s)); setSession(s); }} />
      </div>
    );
  }

  const add = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    run(async () => {
      const t = await api('/tasks', { method: 'POST', token, body: { title, priority, category } });
      setTasks((p) => [...p, t]);
      setTitle('');
    });
  };
  const update = (id, patch) => run(async () => {
    const t = await api(`/tasks/${id}`, { method: 'PUT', token, body: patch });
    setTasks((p) => p.map((x) => (x.id === id ? t : x)));
  });
  const remove = (id) => run(async () => {
    await api(`/tasks/${id}`, { method: 'DELETE', token });
    setTasks((p) => p.filter((x) => x.id !== id));
  });
  const clearAll = () => window.confirm('Delete all your tasks?') && run(async () => {
    await api('/tasks', { method: 'DELETE', token });
    setTasks([]);
  });
  const saveEdit = () => { if (editing.title.trim()) update(editing.id, { title: editing.title }); setEditing(null); };

  const done = tasks.filter((t) => t.completed).length;
  const pct = tasks.length ? (done / tasks.length) * 100 : 0;

  return (
    <div className="app">
      <Header />
      <div className="who">
        Signed in as {session.name} <button className="link" onClick={signOut}>Sign out</button>
      </div>

      <form className="composer" onSubmit={add}>
        <div className="entry">
          <input placeholder="Enter your task" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Task title" />
          <button className="add" type="submit">Add Task</button>
        </div>
        <div className="selects">
          <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority">
            {['High', 'Medium', 'Low'].map((o) => <option key={o}>{o}</option>)}
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            {['General', 'Work', 'Personal', 'Study'].map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}

      <ul className="tasks">
        {tasks.length === 0 && <li className="empty">No tasks yet. Add your first one above.</li>}
        {tasks.map((t) => (
          <li key={t.id} className={`task ${t.completed ? 'done' : ''}`}>
            <span className="title">
              {editing?.id === t.id ? (
                <input autoFocus value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  onKeyDown={(e) => (e.key === 'Enter' ? saveEdit() : e.key === 'Escape' && setEditing(null))} onBlur={saveEdit} />
              ) : (
                <><span className="name">{t.title}</span> <small>({t.priority}, {t.category})</small></>
              )}
            </span>
            <span className="actions">
              <button onClick={() => setEditing({ id: t.id, title: t.title })}>Edit</button>
              <button className={t.completed ? 'undo' : ''} onClick={() => update(t.id, { completed: !t.completed })}>
                {t.completed ? 'Undo' : 'Complete'}
              </button>
              <button onClick={() => remove(t.id)}>Delete</button>
            </span>
          </li>
        ))}
      </ul>

      <p className="count">{done} of {tasks.length} tasks completed</p>
      <div className="bar" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin="0" aria-valuemax="100">
        <div style={{ width: `${pct}%` }} />
      </div>
      {tasks.length > 0 && <button className="clear" onClick={clearAll}>Clear All Tasks</button>}
    </div>
  );
}

function Header() {
  return (
    <header>
      <h1>Task<span>Buddy</span></h1>
      <p>Your friendly task manager</p>
    </header>
  );
}
