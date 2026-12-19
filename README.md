# SupportDesk

A customer support ticket system built with MongoDB, Express, React and Node.js.

![Administrator dashboard with statistics and charts](docs/screenshots/admin-dashboard.png)

## The problem

Support requests that arrive by email or chat are easy to lose, and nobody can see who is handling what.
SupportDesk turns each request into a ticket with an owner, a status, a conversation and a history.

## Features

**Customers** register, create tickets, reply, edit a ticket while it is open, and reopen it within 7 days of
being resolved. They only ever see their own tickets, and never the internal notes.

**Support agents** work on the tickets assigned to them in a list or on a drag-and-drop board. They reply, write
internal notes, change status and priority, see their next deadlines, and record tickets for customers. They can
read unassigned tickets but not change them.

**Administrators** see everything, assign agents directly from a list, delete tickets, manage accounts, set the
service level targets, and follow trends, deadlines and agent performance.

Everyone gets notifications, search, filters, sorting, an activity history, profile settings, a light and a dark
theme, and a layout that works on phones.

## Screenshots

These show the application running with its sample data.

| Ticket details (agent) | Board (administrator) |
|---|---|
| ![Ticket with conversation, internal note, actions and service level](docs/screenshots/ticket-details.png) | ![Tickets in four columns by status](docs/screenshots/board.png) |

| Analytics | Dark theme |
|---|---|
| ![Key figures and charts](docs/screenshots/analytics.png) | ![Administrator dashboard in the dark theme](docs/screenshots/admin-dashboard-dark.png) |

| Ticket list | Phone layout |
|---|---|
| ![Ticket list with filters and deadlines](docs/screenshots/ticket-list.png) | ![Dashboard on a phone](docs/screenshots/phone.png) |

| Customer dashboard | User management |
|---|---|
| ![Customer statistics and recent tickets](docs/screenshots/customer-dashboard.png) | ![List of users with account actions](docs/screenshots/user-management.png) |

| Login |
|---|
| ![Login page](docs/screenshots/login.png) |

## Technology

| Part | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, Axios, custom CSS, Lucide icons |
| Backend | Node.js, Express 5, Zod, JSON Web Tokens, bcrypt, Helmet |
| Database | MongoDB with Mongoose |
| Tests | Jest, Supertest, Vitest, React Testing Library |

## Run it locally

You need **Node.js 22.22.2+, 24.15+ or 26+**, and a MongoDB database, either
[Atlas](https://www.mongodb.com/atlas) or local.

**1. Backend** (http://localhost:5001)

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `backend/.env`:

| Variable | Meaning |
|---|---|
| `PORT` | API port, 5001 by default |
| `NODE_ENV` | `development` or `production` |
| `MONGODB_URI` | Connection string, including the database name |
| `JWT_SECRET` | At least 32 random characters. `.env.example` has a command that creates one |
| `JWT_EXPIRES_IN` | How long a login lasts, such as `1d` |
| `CLIENT_URL` | Address of the website |

```bash
npm run seed    # sample users and tickets
npm run dev
```

**2. Frontend** (http://localhost:5173), in a second terminal

```bash
cd frontend
npm install
npm run dev
```

### Sample accounts

| Role | Email |
|---|---|
| Administrator | `admin@example.com` |
| Agents | `agent1@example.com` to `agent3@example.com` |
| Customers | `customer1@example.com` to `customer4@example.com` |

The password for all of them is `Password123!`. They are for development only, and the seed script refuses to
run in production. `npm run seed:reset` **deletes all data** and creates the samples again. Their times are relative
to that moment, so more sample tickets become overdue as days pass. Reset shortly before a demonstration.

Create real staff accounts with a script, because public registration only creates customers:

```bash
cd backend
npm run create-staff -- --role agent --name "Full Name" --email someone@example.com
```

### Commands

| Command | Backend | Frontend |
|---|---|---|
| `npm run dev` | Development server | Development server |
| `npm start` | Production server | |
| `npm run build` | | Production build in `dist/` |
| `npm test` | API and model tests | Interface tests |
| `npm run lint` | Code checks | Code checks |

## Architecture

```
React pages -> hooks -> services
                          |  /api, with the login cookie
                          v
Express: security middleware -> route -> authenticate -> authorize -> validate
                          |
                          v
         controller -> service (business rules) -> Mongoose model -> MongoDB
```

```
backend/
  src/
    app.js          root file that brings everything together
    server.js       connects to the database and starts listening
    config/         environment and database
    models/         User, Ticket, Comment, Notification, SlaPolicy
    routes/         addresses and who may use them
    middleware/     login, roles, validation, rate limits, errors
    controllers/    read the request, send the response
    services/       business rules; ticketPolicy.js holds every ticket permission
    validators/     Zod schemas
  scripts/          seed data and staff accounts
  tests/
frontend/
  src/
    pages/          one component per screen, grouped by role
    components/     reusable parts
    hooks/          reusable state logic
    context/        who is logged in, theme, unread notifications
    services/       every API call
    utils/          validation, permissions, formatting
    tests/
docs/               how each phase was built, and why
```

### Data

| Model | Main fields | Relationships |
|---|---|---|
| User | name, email, password hash, role, isActive | |
| Ticket | title, description, category, priority, status, deadlines, activityHistory | `createdBy` and `assignedTo` refer to users |
| Comment | message, isInternal, createdAt | `ticketId` refers to a ticket, `author` to a user |
| Notification | type, ticketTitle, readAt | `recipient` and `actor` refer to users, `ticketId` to a ticket |
| SlaPolicy | priority, responseHours, resolutionHours | |

### Ticket lifecycle

| From | To | Who |
|---|---|---|
| Open | In Progress | Assigned agent, administrator |
| In Progress | Resolved or Open | Assigned agent, administrator |
| Resolved | Closed | Assigned agent, administrator |
| Resolved | Open | Customer within 7 days; assigned agent or administrator at any time |
| Closed | Open | Administrator |

Every other change is refused.

### Service levels

Each priority has a target for the first reply and for the resolution. Administrators can change them.

| Priority | First response | Resolution |
|---|---|---|
| Critical | 1 hour | 4 hours |
| High | 4 hours | 24 hours |
| Medium | 8 hours | 72 hours |
| Low | 24 hours | 120 hours |

The clock runs day and night. A new priority recalculates the deadlines, and reopening a ticket restarts the
resolution time. Changing a target never moves the deadlines of existing tickets.

## API

| Method | Route | Purpose | Role |
|---|---|---|---|
| GET | `/api/health` | Service status | Public |
| POST | `/api/auth/register` | Create a customer account | Public |
| POST | `/api/auth/login` | Log in | Public |
| POST | `/api/auth/logout` | Log out | Public |
| GET | `/api/auth/me` | Current user | Any logged-in user |
| PATCH | `/api/auth/me` | Change the own name | Any logged-in user |
| PATCH | `/api/auth/password` | Change the own password and end other sessions | Any logged-in user |
| GET | `/api/tickets` | List, search and filter tickets | Any; limited to visible tickets |
| POST | `/api/tickets` | Create a ticket; staff name the customer with `customerId` | Any logged-in user |
| GET | `/api/tickets/:id` | One ticket with its history | Any; limited to visible tickets |
| PATCH | `/api/tickets/:id` | Change details, priority or status | Depends on the field |
| DELETE | `/api/tickets/:id` | Delete a ticket and its comments | Administrator |
| PATCH | `/api/tickets/:id/assign` | Assign or unassign an agent | Administrator |
| GET | `/api/tickets/:id/comments` | Read the conversation | Any; limited to visible tickets |
| POST | `/api/tickets/:id/comments` | Reply, or add a note with `isInternal` | Owner (replies only), assigned agent, administrator |
| GET | `/api/dashboard/stats` | Statistics for the user's role | Any logged-in user |
| GET | `/api/analytics` | Figures for a period | Administrator |
| GET | `/api/activity` | Every change and reply | Administrator |
| GET | `/api/notifications` | Own notifications | Any logged-in user |
| GET | `/api/notifications/unread-count` | Number of unread ones | Any logged-in user |
| PATCH | `/api/notifications/:id/read` | Mark one as read | Its recipient |
| PATCH | `/api/notifications/read-all` | Mark all as read | Any logged-in user |
| GET | `/api/sla-policies` | Read the service level targets | Administrator |
| PATCH | `/api/sla-policies/:priority` | Change a target | Administrator |
| GET | `/api/users/customers` | Find a customer for a new ticket | Agent, administrator |
| GET | `/api/users` | List, search and filter users | Administrator |
| GET | `/api/users/:id` | One user | Administrator |
| PATCH | `/api/users/:id/status` | Activate or deactivate an account | Administrator |

Responses are `{ "success": true, "data", "meta"? }` or
`{ "success": false, "error": { "code", "message", "details"? } }`.
Parameters and examples are in [docs/phase-3-backend.md](docs/phase-3-backend.md) and
[docs/phase-7-enhancement.md](docs/phase-7-enhancement.md).

## Security

- Passwords are hashed with bcrypt and never returned.
- Login uses a signed token in an HttpOnly cookie, which page scripts can't read.
- The server loads the user's role from the database on every request and never trusts the browser.
- Other customers' tickets answer with 404, so their existence isn't revealed.
- Internal notes are removed in the database query, so no customer response contains them or their number.
- Changing a password ends every other session.
- All input is validated. Login and registration are rate limited, and writes from other websites are refused.

## Testing

```bash
cd backend && npm test     # 115 tests, using a temporary in-memory database
cd frontend && npm test    # 66 tests
```

The first backend run downloads a MongoDB binary. Manual checks for each role are in
[docs/manual-testing.md](docs/manual-testing.md).

## Known limitations

- Pages don't update by themselves when someone else makes a change. Only the number of unread notifications is
  refreshed, once a minute.
- Approaching deadlines are shown as countdowns, but nobody is notified about them.
- Service levels don't know about office hours, weekends or holidays.
- There are no file attachments, knowledge base articles or satisfaction ratings.
- There is no password reset or email verification, because the app doesn't send email.
- Logging out removes the cookie, but a stolen copy of the token works until it expires.
- Rate limits are kept in memory, so they reset on restart and aren't shared between servers.
- Search matches any part of the text, which would need a search index for very large collections.
- Charts and date filters count days in UTC.
- The project hasn't been deployed. Hosting needs HTTPS, with the website and `/api` on the same domain. Behind a
  reverse proxy, Express's `trust proxy` setting must be configured for rate limits to work per visitor.

## AI tools used

**Code0** activities are recorded in [docs/code0-log.md](docs/code0-log.md): what was asked, how it helped, what
was verified independently, and the outcome.
