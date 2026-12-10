# TaskBuddy

**Your friendly task manager** — a full-stack web app for creating, updating and tracking tasks, with user accounts and live sync across tabs and devices.

<!-- Add a screenshot: save it as docs/screenshot.png and uncomment the line below -->
<!-- ![TaskBuddy screenshot](docs/screenshot.png) -->

## Features

- **User authentication and authorization**: register and sign in with email and password. Passwords are hashed with bcrypt and sessions use JWT. Each user can only access their own tasks.
- **Full CRUD**: add tasks with a priority (High, Medium, Low) and a category, edit titles inline, mark tasks complete or undo them, delete one task, or clear all.
- **Real-time updates**: WebSockets push changes to every open tab or device signed in as the same user.
- **Progress tracking**: "X of Y tasks completed" with a progress bar.
- **Responsive design**: works on desktop and mobile screens, with keyboard focus styles and reduced-motion support.

## Tech stack

| Layer    | Technology                                      |
| -------- | ----------------------------------------------- |
| Frontend | React 18, Vite, plain CSS                       |
| Backend  | Node.js, Express                                |
| Auth     | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`    |
| Realtime | WebSockets (`ws`)                               |
| Storage  | JSON file (`server/db.json`), easy to swap out  |

## Project structure

```
taskbuddy/
├── server/
│   ├── index.js        # Express API, auth middleware, WebSocket server
│   └── package.json
└── client/
    ├── index.html
    ├── vite.config.js  # dev proxy for /api and /ws
    └── src/
        ├── main.jsx
        ├── App.jsx     # task list UI
        ├── Auth.jsx    # sign in / register form
        ├── api.js      # fetch helper
        └── index.css
```

## Getting started

**Prerequisites:** Node.js 18 or newer.

```bash
# 1. Clone
git clone https://github.com/<your-username>/taskbuddy.git
cd taskbuddy

# 2. Start the API (http://localhost:4000)
cd server
npm install
npm start

# 3. In a second terminal, start the client (http://localhost:5173)
cd client
npm install
npm run dev
```

Open <http://localhost:5173>, create an account and add a task. To see real-time sync, open a second tab, sign in as the same user and make a change in either tab.

### Configuration

| Variable     | Default                | Description                              |
| ------------ | ---------------------- | ---------------------------------------- |
| `PORT`       | `4000`                 | API port                                 |
| `JWT_SECRET` | `dev-secret-change-me` | Secret used to sign tokens. **Change it in production.** |

## API reference

All task routes require the header `Authorization: Bearer <token>`.

| Method   | Endpoint             | Description                              |
| -------- | -------------------- | ---------------------------------------- |
| `POST`   | `/api/auth/register` | Create an account → `{ token, name }`   |
| `POST`   | `/api/auth/login`    | Sign in → `{ token, name }`              |
| `GET`    | `/api/tasks`         | List your tasks                          |
| `POST`   | `/api/tasks`         | Create a task (`title`, `priority`, `category`) |
| `PUT`    | `/api/tasks/:id`     | Update `title`, `priority`, `category` or `completed` |
| `DELETE` | `/api/tasks/:id`     | Delete one task                          |
| `DELETE` | `/api/tasks`         | Delete all your tasks                    |

**WebSocket:** connect to `/ws?token=<jwt>`. The server sends `{ "type": "tasks-changed" }` whenever your tasks change, and the client reloads its list.

## Roadmap

- Replace the JSON file with MongoDB or PostgreSQL
- Due dates, search and filters
- Refresh tokens and password reset
- Automated tests

## Contributing

Issues and pull requests are welcome. For larger changes, please open an issue first to discuss what you would like to change.

## License

[MIT](LICENSE)
