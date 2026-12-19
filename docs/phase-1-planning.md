# Phase 1: Planning

This phase produced decisions, not code. Rules marked "Phase 3" below are designed but not built yet.

## The problem

Support requests that arrive by email or chat get lost, and nobody can see who is handling what.
SupportDesk gives each request a ticket with an owner, a status and a history.

- **Customers** create tickets and follow their progress.
- **Agents** work on the tickets assigned to them.
- **Administrators** assign work, manage accounts and see the overall picture.

## Architecture

```
React (port 5173)
  pages -> hooks -> services
        |  HTTP requests to /api
        v
Express (port 5001)
  middleware -> routes -> controllers -> services -> models
        |
        v
MongoDB Atlas
```

This is a **modular monolith**: one backend application, divided by responsibility.
Microservices would add deployment and networking work that a project this size doesn't need.

| Layer | Its one job |
|---|---|
| Route | Connect a URL and method to a controller |
| Middleware | Checks shared by many routes, such as "is this user logged in?" |
| Controller | Read the request, call a service, send the response |
| Service | Business rules, such as "only admins assign tickets" |
| Model | The shape of the data and how it is stored |

Because services know nothing about HTTP, a rule lives in one place and is easy to test.

## Data relationships

```
User (customer) 1 ---< Ticket.createdBy
User (agent)    1 ---< Ticket.assignedTo   (empty until assigned)
Ticket          1 ---< Comment.ticketId
User            1 ---< Comment.author
Ticket          contains activityHistory[]
```

MongoDB can **reference** a document by its id or **embed** data inside another document.

- Users are referenced. If someone changes their name, it changes in one place.
- Activity history is embedded. It is small and always shown with its ticket.
- Comments are referenced. They can grow without limit and have their own endpoints.

## Business rules (Phase 3)

| From | To | Who |
|---|---|---|
| Open | In Progress | Assigned agent, admin |
| In Progress | Open, Resolved | Assigned agent, admin |
| Resolved | Closed | Assigned agent, admin |
| Resolved | Open | Owner within 7 days; assigned agent or admin at any time |
| Closed | Open | Admin |

| Action | Customer | Agent | Admin |
|---|---|---|---|
| View ticket and comments | Own | Assigned; unassigned is read-only | All |
| Reply, unless Closed | Own | Assigned | All |
| Edit title and description | Own, while Open | No | Yes |
| Change priority | Only at creation | Assigned | All |
| Assign, delete, manage users | No | No | Yes |

Three choices were confirmed before building:

1. Only administrators assign tickets.
2. Customers can reopen a ticket for 7 days after it is resolved.
3. Staff accounts are created by a script, never by public registration.

## Security decisions (Phase 3)

| Decision | Reason |
|---|---|
| Store the login token (JWT) in an HttpOnly cookie | Page JavaScript can't read it, so a script injection bug can't steal it directly |
| `SameSite=Lax` plus an `Origin` check | Stops other websites sending requests as the logged-in user (CSRF) |
| Put only the user id in the token | Role and active status are read from the database, so deactivation is immediate |
| Return 404 for another customer's ticket | A 403 would confirm that the ticket exists |
| Accept only listed fields | Sending `role: "admin"` at registration has no effect |

## Changes made after planning

- Folders are named `backend/` and `frontend/` instead of `server/` and `client/`.
- The database is MongoDB Atlas instead of a local server.
- The accent colour is indigo, taken from the reference screenshot, instead of blue.
- Models and seeding moved from Phase 3 to Phase 2, because seeding needs the models.
