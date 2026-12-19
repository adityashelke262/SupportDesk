# Phase 4: Frontend

## What works now

All three roles can do their work in the browser, using the real API.

| Address | Customer | Agent | Admin |
|---|---|---|---|
| `/login`, `/register` | Log in, or create a customer account | Log in | Log in |
| `/` | Own numbers, recent tickets | Workload, recent activity | Totals, agent workload, recent activity |
| `/tickets` | My tickets | Assigned tickets | All tickets |
| `/tickets/new` | Create a ticket | No | No |
| `/tickets/:id` | Read, reply, edit while open, reopen | Read, reply, change status and priority | Everything, plus assign and delete |
| `/unassigned` | No | Read unassigned tickets | No |
| `/users` | No | No | Activate and deactivate accounts |

> **Changed in Phase 5:** charts, search and filters were added, and `usePageParam` was replaced by
> `useListParams`. See [Phase 5](phase-5-dashboards-and-filters.md).

## How the code is organised

| Folder | Job |
|---|---|
| `src/pages/` | One component per screen, grouped by role |
| `src/components/common/` | Building blocks: button, form field, modal, pagination, messages |
| `src/components/tickets/` | Ticket table, card, form, conversation, actions, history |
| `src/components/dashboard/` | Statistic cards, activity feed, workload table |
| `src/components/layout/` | Sidebar, navbar and page frames |
| `src/components/routing/` | Decides who may open which page |
| `src/context/` | Who is logged in |
| `src/hooks/` | Reusable state logic |
| `src/services/` | Every API call |
| `src/utils/` | Validation, permissions, formatting, constants |

Components never call Axios. They call a service, so a change in the API affects one file.

## Follow one action

An agent selects "Mark as resolved":

1. `TicketActions.jsx` calls `run` from the `useAction` hook, which disables the buttons.
2. `ticketService.updateTicket` sends `PATCH /api/tickets/:id` with `{ "status": "Resolved" }`.
3. The browser attaches the login cookie by itself.
4. The backend checks every rule and returns the updated ticket.
5. `onUpdated` puts that ticket into the page's state with `setData`.
6. React redraws the badge, the buttons and the activity list. The page doesn't reload.

If the API refuses, `useAction` keeps the error and the page shows its message.

## Key ideas

### Login state

JavaScript can't read the login cookie, so `AuthProvider` asks `GET /api/auth/me` when the app starts.
The answer is shared through **React Context**, which lets any component read it with `useAuth()`.

If any later request says the session is over, `apiClient.js` tells `AuthProvider`, which clears the
user. Protected pages then redirect to login.

### Protected routes

| Component | Rule |
|---|---|
| `ProtectedRoute` | Not logged in? Go to login, and remember the page |
| `GuestRoute` | Already logged in? Skip login and registration |
| `RoleRoute` | Wrong role? Show "Page not found" |

This is **convenience, not security**. Anyone can change code running in their own browser. Real protection
is the backend, which checks every request again.

### Hooks

A hook is a function that gives components reusable state.

| Hook | What it does |
|---|---|
| `useAuth` | The current user, `login`, `register` and `logout` |
| `useFetch` | Loads data and tracks loading and errors |
| `useAction` | Runs a button action, blocks double clicks and keeps the error |
| `useForm` | Form values, validation, and errors from the server |
| `usePageParam` | Keeps the page number in the address, so refresh and back work |

`useFetch` runs again when its function changes. That is why functions with inputs are wrapped in
`useCallback`, which keeps the same function until an input changes.

### Forms

The inputs are **controlled**: React state holds the value, and typing updates it. `validation.js` gives
instant feedback and the backend repeats every check. Server errors for a field appear beside that field.

### Permissions in two places

`ticketPermissions.js` decides which buttons to show, and `backend/src/services/ticketPolicy.js` enforces the
rules. If the two ever disagree, the backend wins and the user sees its message. Change both together.

### Responsive design and accessibility

- Below 860 pixels the sidebar becomes a drawer. Below 720 pixels table rows become cards.
- Every input has a label, and its error is linked to it for screen readers.
- Priority uses an icon as well as a colour.
- The confirmation window is a native `<dialog>`, which keeps keyboard focus inside and closes with Escape.

## Tests

25 frontend tests pass.

| File | Tests | What it proves |
|---|---|---|
| `auth.test.jsx` | 13 | Login, registration, redirects, loading, errors, blocked pages |
| `tickets.test.jsx` | 9 | Form, list, replies, status changes, assignment, deletion |
| `ticketPermissions.test.js` | 3 | Which actions each role is offered |

They render the real app and replace only the service functions, so no server is needed.

The production build was also used in Chrome by all three roles, against a temporary database. A ticket was
created, assigned, answered, resolved, reopened and deleted. Deactivation, registration, logout and
390-pixel screens were checked too.

## Try it yourself

Start both servers and open `http://localhost:5173`. The password for every sample account is `Password123!`.

1. Log in as `customer1@example.com` and create a ticket.
2. In a private window, log in as `admin@example.com`, open it and assign Priya Nair.
3. Log out there, then log in as `agent1@example.com`. Start work, reply, and mark it as resolved.
4. Reload the customer's window, read the reply, and reopen the ticket.
5. As the customer, open `/users`. You should see "Page not found".

## Known limitations

- Pages don't update by themselves when someone else makes a change. Reload to see it.
- The assignment list shows at most 100 active agents.
- The browser console shows a 401 when a visitor opens the site. That is the normal "am I logged in?" check.
- There is no password reset, because the project doesn't send email.

## Questions an interviewer might ask

**Why Context instead of Redux?** Only the current user is shared across the app. Everything else belongs to
one page, so Redux would add code without solving a problem.

**Why not keep the token in localStorage?** Any script on the page could read it there. An HttpOnly cookie
can't be read by scripts.

**What does the cleanup in `useFetch` prevent?** An old, slow reply overwriting newer data after you have
moved to another page.

**Why validate in the browser if the server does it too?** For speed and clarity. The server check is the one
that protects the data.

**What is the difference between props and state?** Props are passed in by the parent. State belongs to the
component and makes it redraw when it changes.
