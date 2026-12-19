# Phase 6: Testing, security review and final documentation

No new features were added. This phase tried to break the application, fixed what broke, and completed the
[README](../README.md).

## Bugs found and fixed

### 1. Bad requests were reported as server errors

- **Symptom:** a malformed address, an unknown text encoding or a null character in a search returned 500.
- **Cause:** the error handler knew only some kinds of bad request. Everything else became "our fault".
- **Fix:** `errorHandler.js` now respects the 4xx status that Express attaches to such errors, and
  `validators/common.js` rejects null characters in searches.
- **Why it matters:** 500 errors are supposed to mean that something needs repair. False alarms hide real ones.

### 2. A strange address crashed the ticket list

- **Symptom:** `/tickets?__proto__=1` showed "Something went wrong".
- **Cause:** `useListParams` looked up `allowed[name]`. Every JavaScript object inherits names such as
  `__proto__` and `constructor`, so the lookup found something that wasn't a filter.
- **Fix:** `Object.hasOwn(allowed, name)` accepts only names we defined.
- **Why it matters:** the address is user input, like a form field.

Both have automated tests.

## Security review

A script sent hostile requests to the server in production mode, using a temporary database.

| Attack | Result |
|---|---|
| Customer reading, editing, deleting, assigning or answering another customer's ticket | Refused |
| Customer or agent using administrator endpoints | Refused |
| Query objects such as `{"$gt": ""}` as login details | Refused |
| Search text built to make regular expressions slow | Treated as plain text |
| HTML and scripts in a ticket | Shown as text; nothing ran in Chrome |
| Reading the login cookie with JavaScript | Not possible |
| Writes from another website | Refused |
| Very large or malformed bodies | Refused |
| Forged, unsigned or expired tokens | Refused (automated tests) |
| Password hashes in responses | None found in user, ticket or dashboard responses |

Also checked:

- The production cookie has `HttpOnly`, `Secure` and `SameSite=Lax`.
- `npm audit` reports no known problems in the packages the application runs on. The moderate warnings in the
  backend come from Jest, which is only used for testing.
- No password, connection string or secret appears in any commit.

**Why does React stop the script attack?** It inserts text as text. Only `dangerouslySetInnerHTML` would treat
it as HTML, and this project never uses it.

## Final verification

| Check | How |
|---|---|
| Clean installation | A copy without `node_modules` was installed with `npm ci`, then linted, tested and built |
| Automated tests | 88 backend and 44 frontend tests |
| All three roles | Full ticket lifecycle in Chrome on a temporary database |
| Atlas | A ticket was created, assigned, answered, resolved and deleted through the website |
| Screenshots | Taken from the running application with its sample data |

## Before publishing

1. Fill in [code0-log.md](code0-log.md) with 3 to 5 real activities and screenshots.
2. Read the "AI tools used" section of the README and correct anything that doesn't match your experience.
3. Go through [manual-testing.md](manual-testing.md) yourself.
4. Push to a public repository, then open it in a private window to check what others see.

## What to study first

1. `backend/src/services/ticketPolicy.js`: who may do what
2. `backend/src/services/ticketService.js`: how a change is checked and saved
3. `backend/src/middleware/authenticate.js` and `backend/src/utils/token.js`: login
4. `frontend/src/hooks/useFetch.js`: loading data
5. `frontend/src/context/AuthProvider.jsx`: who is logged in

For each one, close the file and explain it aloud. Then change something, predict which test fails, and run it.

## Questions an interviewer might ask

**How did you test security?** By sending requests the website never would, directly to the API, for each role.

**Which bug taught you the most?** Choose one from this page or [Phase 5](phase-5-dashboards-and-filters.md) and
explain the symptom, the cause, the fix and the test.

**What would you improve next?** Live updates, password reset by email, and shared rate limits for more than one
server.
