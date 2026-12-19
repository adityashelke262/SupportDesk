# Phase 3: Backend API

## What works now

The whole API is finished: login, tickets, comments, assignment, user management and dashboard
statistics. Every permission is enforced on the server. The website doesn't use these endpoints until Phase 4.

## Endpoints

| Method | Route | Purpose | Who |
|---|---|---|---|
| GET | `/api/health` | Service status | Anyone |
| POST | `/api/auth/register` | Create a customer account and log in | Anyone |
| POST | `/api/auth/login` | Log in | Anyone |
| POST | `/api/auth/logout` | Log out | Anyone |
| GET | `/api/auth/me` | The logged-in user | Any role |
| GET | `/api/tickets` | List visible tickets | Any role |
| POST | `/api/tickets` | Create a ticket | Customer |
| GET | `/api/tickets/:id` | One ticket with its history | Any role that can see it |
| PATCH | `/api/tickets/:id` | Change details, priority or status | Depends on the field |
| DELETE | `/api/tickets/:id` | Delete a ticket and its comments | Admin |
| PATCH | `/api/tickets/:id/assign` | Assign, or unassign with `null` | Admin |
| GET | `/api/tickets/:id/comments` | Read the conversation | Any role that can see the ticket |
| POST | `/api/tickets/:id/comments` | Reply | Owner, assigned agent, admin |
| GET | `/api/dashboard/stats` | Statistics for the user's role | Any role |
| GET | `/api/users` | List users | Admin |
| GET | `/api/users/:id` | One user | Admin |
| PATCH | `/api/users/:id/status` | Activate or deactivate | Admin |

**List options**

- All lists accept `page` and `limit` (at most 100).
- Tickets also accept `search`, `status`, `priority`, `category`, `assignedTo` (`me`, `unassigned` or an
  agent id) and `sort` (`newest`, `oldest` or `updated`).
- Users also accept `search`, `role` and `isActive`.

Lists return `meta`: `{ page, limit, total, totalPages }`.

## Follow one request

An agent resolves a ticket with `PATCH /api/tickets/:id` and the body `{ "status": "Resolved" }`.

1. `app.js` runs the shared middleware. `verifyOrigin` checks which website sent the request.
2. `authenticate` reads the cookie, checks the token and loads the user.
3. `validate` checks the id and body, and puts the clean values in `req.validated`.
4. `ticketController.update` passes them to the service.
5. `ticketService.updateTicket` finds the ticket, but only if this agent may see it.
6. `ticketPolicy.assertCanUpdate` checks the rules.
7. `saveChanges` stores the new status and the history entry together.
8. The controller sends the updated ticket. If any step throws, `errorHandler` answers instead.

## New files

| File | Job |
|---|---|
| `src/validators/` | Zod schemas describing valid input |
| `src/middleware/validate.js` | Applies those schemas |
| `src/middleware/authenticate.js` | `authenticate` (who are you?) and `authorize` (is your role allowed?) |
| `src/middleware/verifyOrigin.js` | CSRF protection |
| `src/middleware/rateLimiter.js` | Slows down password guessing |
| `src/utils/token.js` | Creates and checks the login token and cookie |
| `src/utils/query.js` | Safe text search and pagination |
| `src/services/ticketPolicy.js` | **Every ticket permission and status rule** |
| `src/services/` (others) | Business logic for each feature |
| `src/controllers/`, `src/routes/` | One file per feature |
| `scripts/create-staff.js` | Creates real agent and admin accounts |

If you read only one file closely, read `ticketPolicy.js`.

## Key ideas

### JWT login

A JWT is a small piece of text signed with `JWT_SECRET`. Anyone can read it, but nobody can change it
without breaking the signature.

1. Login compares the password with the stored hash.
2. The server signs a token containing the user id and puts it in a cookie.
3. The browser sends that cookie with every request, and `authenticate` checks it.

| Cookie setting | Effect |
|---|---|
| `HttpOnly` | Page JavaScript can't read it |
| `Secure` (production) | Sent only over HTTPS |
| `SameSite=Lax` | Not sent with writes coming from other sites |
| `Path=/api` | Sent only to the API |

The role is **not** in the token. It is read from the database each time, so deactivating someone works
on their next request.

### Role-based access and ownership

There are two separate questions:

- **Role:** may this kind of user do this at all? `authorize('admin')` answers it in the route.
- **Ownership:** may this user touch this ticket? `visibleTo(user)` answers it in the database query.

`visibleTo` is added to every ticket lookup. A customer asking for someone else's ticket gets 404,
exactly as if it didn't exist.

### Validation

Zod checks input before any business logic runs.

- Registration and ticket creation **drop** unknown fields, so `role: "admin"` does nothing.
- Updates **reject** unknown fields, so a mistake such as sending `assignedTo` is reported.

### Status rules

`TRANSITIONS` in `ticketPolicy.js` lists the allowed moves. Anything else returns 409, even for an admin.
Moving to Resolved stores `resolvedAt`, which the 7-day reopening rule uses.

### Two people acting at once

Suppose two people load the same ticket and both change it. `saveChanges` only writes if the ticket is
still exactly as it was when read. The first write succeeds and the second gets 409 with "Reload it".
This is called **optimistic concurrency control**: no locks, just a check at the moment of saving.

### Pagination and search

`skip` and `limit` fetch one page. Search text is escaped, so `.*` finds those characters rather than
matching everything.

### Aggregation

A MongoDB aggregation is a series of steps run inside the database. `dashboardService.js` uses `$match`
to filter, `$group` to count, `$unwind` to split history lists and `$lookup` to join users with tickets.

## Status codes

| Code | Meaning here |
|---|---|
| 200 / 201 | Success / created |
| 400 | Invalid input |
| 401 | Not logged in, or wrong email or password |
| 403 | Logged in, but not allowed |
| 404 | Doesn't exist, or you may not know that it does |
| 409 | Valid request that conflicts with the current state |
| 429 | Too many login or registration attempts |

## Details added while building

- **Category** follows the same editing rule as title and description.
- **Closed tickets** can't be edited, assigned or answered until an admin reopens them.
- **Only customers** create tickets.
- **Failed logins** are limited to 10 per 15 minutes per address. Successful ones don't count.
- **A reply** updates the ticket's `updatedAt`, so active tickets rise in the `updated` sort.

## Create a staff account

```bash
cd backend
npm run create-staff -- --role agent --name "Full Name" --email someone@example.com
```

It asks for the password without showing it. Passwords aren't accepted as an option because terminals
save commands in their history.

## Tests

84 backend tests pass: 68 new and 16 from Phase 2.

| File | Tests | What it proves |
|---|---|---|
| `auth.test.js` | 13 | Registration, login, logout, forged and expired tokens, deactivation |
| `security.test.js` | 3 | Cross-site writes blocked, no caching, rate limiting |
| `tickets.test.js` | 45 | Visibility, every status move, editing, assignment, deletion, comments |
| `usersAndDashboard.test.js` | 7 | Admin-only access and correct statistics for each role |
| `app.test.js`, `models.test.js` | 16 | Phase 2 behaviour |

A full ticket lifecycle was also run against Atlas with the seeded accounts. Its ticket was deleted afterwards.

## Try it yourself

Start the backend, then run these from any folder. The file `cookies.txt` plays the browser's role.

```bash
curl -c cookies.txt -H "Content-Type: application/json" \
  -d '{"email":"customer1@example.com","password":"Password123!"}' \
  http://localhost:5001/api/auth/login

curl -b cookies.txt "http://localhost:5001/api/tickets?status=Open"
curl -b cookies.txt http://localhost:5001/api/dashboard/stats
curl -b cookies.txt http://localhost:5001/api/users
rm cookies.txt
```

The last request should fail with 403, because a customer can't list users.

## Known limitations

- **Logout** removes the cookie but can't cancel a copied token, which works until it expires (one day).
- **Registration** reveals whether an email is already registered. Hiding that needs email verification.
- **Rate limits** are kept in memory, so they reset on restart and aren't shared between servers.
- **Search** reads many documents because it matches any part of the text. That's fine for thousands of
  tickets; a much larger system would use a search index.
- **Deactivated agents** keep their tickets until an admin reassigns them.
- **Deleting** a ticket takes two steps without a transaction. If the second fails, delete it again.

## Questions an interviewer might ask

**What is the difference between 401 and 403?** 401 means we don't know who you are. 403 means we do, and
the answer is no.

**Why check the user in the database if the token is already signed?** A signature proves the token was
ours, not that the account is still active. The cost is one fast query per request.

**What is CSRF, and why are there two defences?** Another website makes your browser send a request with
your cookie. `SameSite` stops most cases, and the `Origin` check covers the rest, such as other subdomains.

**How do you stop NoSQL injection?** Zod requires text where text is expected, so an object such as
`{ "$ne": null }` is rejected before it reaches a query.

**Why does login compare a hash even when the email is unknown?** Otherwise that answer would be faster,
and the timing would reveal which emails exist.

**Why put rules in a policy file instead of the controller?** Each rule exists once, can be read in one
place, and applies to every route that uses it.
