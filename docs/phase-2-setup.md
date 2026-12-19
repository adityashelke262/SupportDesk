# Phase 2: Setup, models and interface shell

## What works now

- The API starts, connects to MongoDB Atlas and reports its health.
- The `User`, `Ticket` and `Comment` models are complete, and Atlas holds sample data.
- The website has its layout, colours and fonts, and shows live API and database status.

Login, ticket endpoints and role pages come in Phases 3 and 4.

> **Changed in Phase 4:** the status page (`SystemStatus.jsx`), `healthService.js` and `App.test.jsx` were
> replaced by the real dashboards and tests. Below is how the project looked at the end of Phase 2.

## Follow one request

Opening `http://localhost:5173` touches every layer. Read the files in this order:

1. `frontend/src/main.jsx` starts React, and `App.jsx` picks the page for the address.
2. `pages/SystemStatus.jsx` calls the `useFetch` hook with `getHealth`.
3. `services/healthService.js` asks `apiClient.js` for `/api/health`.
4. Vite forwards anything starting with `/api` to port 5001 (`frontend/vite.config.js`).
5. `backend/src/app.js` runs the shared middleware, then passes the request to `routes/index.js`.
6. `routes/healthRoutes.js` calls `controllers/healthController.js`.
7. The controller checks the database and replies:
   `{ "success": true, "data": { "api": "up", "database": "connected" } }`
8. `apiClient.js` unwraps the reply, `useFetch` stores it in state, and React draws the cards.

Every later feature follows this path, with validation and a service added on the backend.

## Backend files

| File | Purpose |
|---|---|
| `src/server.js` | Starts everything: connects to the database, then opens the port |
| `src/app.js` | **Root file.** Brings middleware, models and routes together |
| `src/config/env.js` | Reads and checks environment variables |
| `src/config/database.js` | Connects, disconnects and reports connection state |
| `src/models/` | The three schemas, exported together by `index.js` |
| `src/routes/index.js` | The map of the API: every feature router is mounted here |
| `src/controllers/healthController.js` | Answers the health check |
| `src/middleware/errorHandler.js` | Turns every error into a consistent response |
| `src/utils/constants.js` | Allowed roles, statuses, priorities and categories |
| `src/utils/AppError.js` | An expected error with a status code |
| `src/utils/apiResponse.js` | Builds the success and error formats |
| `scripts/seed.js`, `scripts/seedData.js` | Sample data and the script that loads it |
| `tests/` | Automated tests |

**Why are `app.js` and `server.js` separate?** `app.js` never opens a port, so tests can import it
and send requests without starting a real server.

### What the middleware does

Middleware is a function that runs between receiving a request and answering it. Order matters.

| Order | Middleware | Job |
|---|---|---|
| 1 | `helmet` | Adds security headers |
| 2 | `cors` | Tells browsers that only our website may read responses |
| 3 | `express.json` | Parses JSON bodies, up to 100 KB |
| 4 | `cookieParser` | Reads cookies, used for login in Phase 3 |
| 5 | `morgan` | Logs method, address, status and time, but never bodies |
| 6 | Routes | The actual endpoints |
| 7 | `notFoundHandler` | Answers 404 when no route matched |
| 8 | `errorHandler` | Formats any error from the steps above |

### Errors

All failures look like `{ "success": false, "error": { "code", "message", "details"? } }`.

| Problem | Status |
|---|---|
| Invalid field, id or JSON | 400 |
| Unknown address | 404 |
| Duplicate email | 409 |
| Body too large | 413 |
| Anything unexpected | 500 with a generic message; the detail is logged only on the server |
| Database not connected (health check) | 503 |

Express 5 sends rejected promises to this handler by itself, so controllers need no repeated `try/catch`.

### Environment variables

Settings that differ between machines, and all secrets, live in `backend/.env`. `env.js` checks them
at startup, so a missing value fails immediately with a clear message that never prints the value.
`.gitignore` excludes `.env` and `atlas-credentials.env`; only `.env.example` is committed.

## Models

**Mongoose** adds schemas to MongoDB, which otherwise accepts documents of any shape.

### User

- The password is hashed with **bcrypt** in a `pre('save')` hook. Hashing is one-way and deliberately
  slow, which makes guessing expensive. A random salt gives equal passwords different hashes.
- `select: false` leaves the hash out of queries, and `toJSON` removes it as a second safeguard.
- `unique` on email creates a database index, so duplicates are blocked even when two requests
  arrive together.

### Ticket

- `createdBy` is immutable, so ownership can't change.
- `resolvedAt` will be used for the 7-day reopening rule.
- `activityHistory` records who did what and when.

### Comment

- Belongs to a ticket and an author. It has no `updatedAt` because comments are never edited.

### Indexes

An index lets the database find records without reading all of them. Each one matches a real query.

| Index | Used for |
|---|---|
| Ticket `createdBy + createdAt` | A customer's tickets, newest first |
| Ticket `assignedTo + status` | An agent's workload |
| Ticket `status + priority` | Admin filters |
| Ticket `createdAt` | All tickets, newest first |
| Comment `ticketId + createdAt` | One conversation in order |
| User `role + isActive` | Finding active agents |

## Seed data

`npm run seed` creates 5 users, 7 tickets and 6 comments in the `supportdesk` database.

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | `Password123!` |
| Agent | agent1@example.com, agent2@example.com | `Password123!` |
| Customer | customer1@example.com, customer2@example.com | `Password123!` |

These accounts are for development only. Before putting the app online, remove them or set
`SEED_PASSWORD` in `.env` and reseed, because this password will be public on GitHub.

- The script refuses to run when `NODE_ENV=production`.
- It refuses to run when data already exists.
- `npm run seed:reset` **deletes all users, tickets and comments** and then recreates the samples.

Users are saved one at a time with `create()` because `insertMany()` would skip the hashing hook.

## Frontend files

| File or folder | Purpose |
|---|---|
| `src/App.jsx` | Connects addresses to pages |
| `src/pages/` | One component per screen |
| `src/components/common/` | Loading indicator, error message, page header |
| `src/components/layout/` | Sidebar, navbar and the layout that combines them |
| `src/components/dashboard/` | The statistic card |
| `src/hooks/useFetch.js` | Tracks loading, error and data for any request |
| `src/services/apiClient.js` | The only file that uses Axios directly |
| `src/utils/navigation.js` | Sidebar links |
| `src/styles/tokens.css` | Every colour, font, radius and shadow |

- **Colours** come from your screenshot: indigo accent, lavender sidebar, white rounded cards.
  Components use variables such as `var(--color-primary)`, so a change in `tokens.css` applies everywhere.
- **State** is data that makes React redraw when it changes. `useFetch` keeps three values
  (`data`, `error`, `isLoading`) and ignores a reply that arrives after you leave the page.
- **The proxy** makes the browser see one origin. This will keep the login cookie simple in Phase 3.
- **Small screens:** below 860 pixels the sidebar becomes a drawer opened from the navbar.

## Tests

| Where | Count | What they prove |
|---|---|---|
| `backend/tests/app.test.js` | 5 | Health check, 404, invalid JSON, CORS |
| `backend/tests/models.test.js` | 11 | Hashing, hidden password, duplicate email, defaults, allowed values |
| `frontend/src/App.test.jsx` | 3 | Loading, error with retry, not-found page |

Backend tests use a temporary in-memory MongoDB. `tests/setupEnv.js` replaces the database address
before anything loads, so tests can't touch Atlas.

## Check it yourself

1. Run `npm run dev` in `backend/`, and again in `frontend/` in a second terminal.
2. Open `http://localhost:5173`. Both cards should show a healthy state.
3. Stop the backend and reload. You should see an error with a "Try again" button.
4. Start the backend and select "Try again". The cards should return.
5. In Atlas, open Browse Collections, then `supportdesk`, then `users`. Passwords should start with `$2b$12$`.
6. Run `npm test` in both folders.

## Known issues

- `npm audit` reports 19 moderate warnings in the backend. They come from Jest, a development tool;
  `npm audit --omit=dev` reports 0. The suggested fix downgrades Jest, so it was not applied.
- Jest prints an "ExperimentalWarning" because Node's ES module support for it is still experimental.
- The "Dashboard" page shows service status until the role dashboards replace it.

## Questions an interviewer might ask

**Why hash passwords instead of encrypting them?** Encryption can be reversed with a key. Hashing can't,
so even someone with the database can't read the passwords.

**What does `populate()` do?** It replaces a stored id with the document it refers to, using another query.

**Why validate in Mongoose if the API will also validate?** The API gives users clear messages early.
The model protects the data from every other path, including scripts.

**Does CORS protect the API?** Not from tools such as curl. It only controls what browsers let other
websites read, so the server still needs its own permission checks.

**What is the event that makes `useFetch` run again?** A change in its dependencies: the fetch function
or the attempt counter, which "Try again" increases.
