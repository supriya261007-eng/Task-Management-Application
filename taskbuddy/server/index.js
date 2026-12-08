import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { WebSocketServer } from 'ws';

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const PORT = process.env.PORT || 4000;
const DB_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'db.json');

// ---- tiny JSON-file "database" (swap for MongoDB/Postgres later) ----
const db = fs.existsSync(DB_FILE) ? JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) : { users: [], tasks: [] };
const save = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

const app = express();
app.use(cors());
app.use(express.json());

// ---- real-time: one socket set per user ----
const sockets = new Map();
const notify = (userId, except) =>
  (sockets.get(userId) || new Set()).forEach((ws) => ws.readyState === 1 && ws.send(JSON.stringify({ type: 'tasks-changed', by: except })));

// ---- auth ----
const sign = (u) => jwt.sign({ id: u.id, name: u.name }, SECRET, { expiresIn: '7d' });
const auth = (req, res, next) => {
  try {
    req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Please sign in again.' });
  }
};

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || password.length < 6)
    return res.status(400).json({ error: 'Enter a name, an email and a password of at least 6 characters.' });
  if (db.users.some((u) => u.email === email.toLowerCase()))
    return res.status(409).json({ error: 'That email is already registered.' });
  const user = { id: randomUUID(), name, email: email.toLowerCase(), hash: await bcrypt.hash(password, 10) };
  db.users.push(user);
  save();
  res.status(201).json({ token: sign(user), name: user.name });
});

app.post('/api/auth/login', async (req, res) => {
  const { email = '', password = '' } = req.body || {};
  const user = db.users.find((u) => u.email === email.toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.hash)))
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  res.json({ token: sign(user), name: user.name });
});

// ---- tasks (CRUD, scoped to the signed-in user = authorization) ----
const mine = (req) => db.tasks.filter((t) => t.userId === req.user.id);

app.get('/api/tasks', auth, (req, res) => res.json(mine(req)));

app.post('/api/tasks', auth, (req, res) => {
  const { title, priority = 'Medium', category = 'General' } = req.body || {};
  if (!title?.trim()) return res.status(400).json({ error: 'Task title is required.' });
  const task = { id: randomUUID(), userId: req.user.id, title: title.trim(), priority, category, completed: false, createdAt: Date.now() };
  db.tasks.push(task);
  save();
  notify(req.user.id, req.headers['x-client-id']);
  res.status(201).json(task);
});

app.put('/api/tasks/:id', auth, (req, res) => {
  const task = mine(req).find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found.' });
  for (const k of ['title', 'priority', 'category', 'completed']) if (k in req.body) task[k] = req.body[k];
  save();
  notify(req.user.id, req.headers['x-client-id']);
  res.json(task);
});

app.delete('/api/tasks/:id', auth, (req, res) => {
  const before = db.tasks.length;
  db.tasks = db.tasks.filter((t) => !(t.id === req.params.id && t.userId === req.user.id));
  if (db.tasks.length === before) return res.status(404).json({ error: 'Task not found.' });
  save();
  notify(req.user.id, req.headers['x-client-id']);
  res.status(204).end();
});

app.delete('/api/tasks', auth, (req, res) => {
  db.tasks = db.tasks.filter((t) => t.userId !== req.user.id);
  save();
  notify(req.user.id, req.headers['x-client-id']);
  res.status(204).end();
});

// ---- server + websocket ----
const server = http.createServer(app);
new WebSocketServer({ server, path: '/ws' }).on('connection', (ws, req) => {
  try {
    const token = new URL(req.url, 'http://x').searchParams.get('token');
    const { id } = jwt.verify(token, SECRET);
    if (!sockets.has(id)) sockets.set(id, new Set());
    sockets.get(id).add(ws);
    ws.on('close', () => sockets.get(id)?.delete(ws));
  } catch {
    ws.close();
  }
});
server.listen(PORT, () => console.log(`TaskBuddy API on http://localhost:${PORT}`));
