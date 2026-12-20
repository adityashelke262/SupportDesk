# SupportDesk

A help desk for a small support team, built with MongoDB, Express, React and Node.js.

![Admin dashboard](docs/screenshots/admin-dashboard.png)

## Why this project

When support requests come in by email or chat, they get lost. Nobody is sure who is handling what, or how long a
customer has been waiting. In SupportDesk every request is a ticket with an owner, a status, a deadline and the
whole conversation in one place.

## What you can do

There are three roles.

**Customers** sign up, raise tickets and reply to them. They can edit a ticket while it is still open and reopen it
up to 7 days after it was resolved. They only see their own tickets.

**Agents** work through the tickets assigned to them, either as a list or on a drag-and-drop board. They can reply,
leave internal notes the customer never sees, change status and priority, and raise a ticket on a customer's behalf.

**Admins** can do all of that on every ticket. They also assign work, manage accounts, set response and resolution
targets, and check how the team is doing on the dashboard and analytics pages.

Everyone gets notifications, search and filters, a light and dark theme, and a layout that works on a phone.

## Screenshots

| Ticket page | Board |
|---|---|
| ![Ticket page](docs/screenshots/ticket-details.png) | ![Board](docs/screenshots/board.png) |

| Analytics | Dark theme |
|---|---|
| ![Analytics](docs/screenshots/analytics.png) | ![Dark theme](docs/screenshots/admin-dashboard-dark.png) |

| Ticket list | On a phone |
|---|---|
| ![Ticket list](docs/screenshots/ticket-list.png) | ![Phone layout](docs/screenshots/phone.png) |

| Customer home | Users | Login |
|---|---|---|
| ![Customer home](docs/screenshots/customer-dashboard.png) | ![Users](docs/screenshots/user-management.png) | ![Login](docs/screenshots/login.png) |

## Built with

- **Frontend:** React 19, Vite, React Router, Axios and plain CSS
- **Backend:** Node.js, Express 5, Zod, JWT, bcrypt, Helmet
- **Database:** MongoDB with Mongoose
- **Tests:** Jest and Supertest for the API, Vitest and Testing Library for the UI

The charts and the board are written by hand, without extra libraries.

## Running it

You need Node.js (22.22.2+, 24.15+ or 26+) and a MongoDB database, local or on Atlas.

Backend, on port 5001:

```bash
cd backend
npm install
cp .env.example .env   # then fill it in
npm run seed           # sample data
npm run dev
```

Frontend, on port 5173, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Settings in `backend/.env`:

| Name | What it is |
|---|---|
| `PORT` | API port |
| `NODE_ENV` | `development` or `production` |
| `MONGODB_URI` | Connection string with the database name |
| `JWT_SECRET` | Long random text, at least 32 characters |
| `JWT_EXPIRES_IN` | How long a login lasts, for example `1d` |
| `CLIENT_URL` | Address of the frontend |

### Trying it out

All sample accounts use the password `Password123!`.

| Role | Email |
|---|---|
| Admin | `admin@example.com` |
| Agents | `agent1@example.com` to `agent3@example.com` |
| Customers | `customer1@example.com` to `customer4@example.com` |

These are for local use only. `npm run seed:reset` wipes the database and loads the samples again. Deadlines are
counted from that moment, so reset before a demo if the data has been sitting for a while.

Signing up only creates customers. To add a real agent or admin:

```bash
npm run create-staff -- --role agent --name "Full Name" --email someone@example.com
```

## How it is put together

A request goes through these steps:

```
route -> login check -> role check -> input validation -> controller -> service -> model
```


<img width="422" height="1762" alt="image" src="https://github.com/user-attachments/assets/9f8a6623-7360-4080-9cb9-cd130713b701" />


The business rules live in `services/`. Everything about who may do what to a ticket is in
`services/ticketPolicy.js`, so there is one place to look. The frontend hides buttons using the same rules, but the
server always checks again.

```
backend/src/    models, routes, middleware, controllers, services, validators
frontend/src/   pages, components, hooks, context, services, utils
docs/           manual checklist, Code0 log and screenshots
```

### Ticket statuses

`Open → In Progress → Resolved → Closed`

A ticket in progress can go back to open. A resolved one can be reopened by the assigned agent or an admin, or by
the customer within 7 days. Only an admin can reopen a closed ticket.

### Deadlines

| Priority | First reply | Resolution |
|---|---|---|
| Critical | 1 h | 4 h |
| High | 4 h | 24 h |
| Medium | 8 h | 72 h |
| Low | 24 h | 120 h |

Admins can change these. The clock runs around the clock, weekends included.

## API

All routes start with `/api`.

| Routes | For |
|---|---|
| `GET /health` | Status check |
| `POST /auth/register`, `/auth/login`, `/auth/logout` | Signing in and out |
| `GET`, `PATCH /auth/me`, `PATCH /auth/password` | Your own account |
| `GET`, `POST /tickets` and `GET`, `PATCH`, `DELETE /tickets/:id` | Tickets (only admins delete) |
| `PATCH /tickets/:id/assign` | Assigning (admin) |
| `GET`, `POST /tickets/:id/comments` | Replies and internal notes |
| `GET /dashboard/stats` | Figures for your role |
| `GET /notifications`, `/notifications/unread-count` | Your notifications |
| `PATCH /notifications/:id/read`, `/notifications/read-all` | Marking them read |
| `GET /users/customers` | Finding a customer (staff) |
| `GET /users`, `/users/:id`, `PATCH /users/:id/status` | Accounts (admin) |
| `GET /analytics`, `/activity` | Reports (admin) |
| `GET /sla-policies`, `PATCH /sla-policies/:priority` | Deadline targets (admin) |

## Security

- Passwords are hashed with bcrypt and never sent back.
- The login token is kept in an HttpOnly cookie, and the role is read from the database on every request.
- Someone else's ticket returns "not found", so its existence is not revealed.
- Internal notes are filtered out in the database query for customers.
- All input is validated, login and sign-up are rate limited, and writes from other sites are blocked.

## Tests

```bash
cd backend && npm test     # 119 tests on an in-memory database
cd frontend && npm test    # 66 tests
```

There is also a [manual checklist](docs/manual-testing.md).

## What is missing

- No live updates. The notification count refreshes every minute, other pages when you reload them.
- No password reset or email verification, since the app sends no email.
- No file attachments, knowledge base or satisfaction ratings.
- Deadlines ignore office hours and holidays.
- A copied login token keeps working after logout until it expires.
- Rate limits are stored in memory, and the app has not been deployed.

## Code0 in use

## Engineering Decisions & Security Testing

During development, I focused on making ticket operations secure, consistent, and reliable.

### Key engineering decisions

- **Role-based access control:** Separate permissions for customers, agents, and administrators.
- **Centralized ticket policies:** Ticket visibility and action permissions are enforced through shared backend policy functions.
- **Optimistic concurrency control:** Ticket updates check the previously read state to prevent conflicting updates from silently overwriting one another.
- **Secure authentication:** JWT-based authentication using HttpOnly cookies, bcrypt password hashing, and database-backed user roles.
- **SLA management:** Priority-based response and resolution deadlines that are recalculated when relevant ticket properties change.
- **Internal notes:** Staff-only comments are filtered at the backend so customers cannot access them.
- **Activity tracking:** Important ticket operations are recorded in the ticket activity history.

### Security validation

I reviewed the main access-control scenarios, including:

- Preventing customers from accessing other customers' tickets.
- Preventing customers from modifying restricted ticket properties.
- Preventing agents from modifying tickets assigned to other agents.
- Restricting ticket assignment and deletion to administrators.
- Preventing inactive accounts from accessing authenticated routes.
- Ensuring registration cannot be used to create administrator accounts.
- Ensuring customers cannot retrieve internal staff notes.

Automated API tests cover the relevant authentication, authorization, and ticket-management behavior. Additional tests were added for identified coverage gaps.

The project also includes a manual testing checklist for validating workflows across all three roles.
[Code0 activity log](docs/code0-log.md).

| Tracing a request through the layers | Planning the security tests |
|---|---|
| ![Code0 tracing whether one customer can read another's ticket](docs/screenshots/code0-investigation.png) | ![Code0's prioritised security test plan](docs/screenshots/code0-test-plan.png) |

| Finding missing coverage | Asking before it writes |
|---|---|
| ![Code0 comparing test scenarios with existing coverage](docs/screenshots/code0-coverage.png) | ![Code0 asking for permission to edit the ticket tests](docs/screenshots/code0-approval.png) |

| Fixing an undeclared variable |
|---|
| ![Code0 trying to declare the url variable, with an edit that found no match](docs/screenshots/code0-url-fix.png) |
