# TaskBuddy – full-stack task manager
React (Vite) client + Node/Express API, JWT auth, per-user CRUD, WebSocket live sync.

## Run
    cd server && npm install && npm start      # API on :4000
    cd client && npm install && npm run dev    # App on :5173 (proxies /api and /ws)

Open http://localhost:5173 in two tabs, sign in as the same user, and watch changes sync live.

## API
POST /api/auth/register | /api/auth/login  -> { token, name }
GET/POST /api/tasks · PUT/DELETE /api/tasks/:id · DELETE /api/tasks (clear all)   [Bearer token]
WS   /ws?token=...  -> "tasks-changed" events

## Next steps
Replace db.json with MongoDB/PostgreSQL, set JWT_SECRET, add due dates/filters.
