# Phase 5: Dashboards, search, filters and edge cases

## What works now

- The admin dashboard has charts for status, priority, category and tickets created per day.
- Ticket lists can be searched, filtered and sorted. User management can be searched and filtered.
- Empty lists, wrong addresses and crashes show a helpful message instead of a blank page.

## Dashboard charts

| Chart | Data from `GET /api/dashboard/stats` | Select a row to |
|---|---|---|
| Tickets by status | `byStatus` | Open the tickets with that status |
| Tickets by priority | `byPriority` | Open the tickets with that priority |
| Tickets by category | `byCategory` (new) | Open the tickets in that category |
| Tickets created | `volume` (new): the last 14 days | Not linked; hover shows the day |

The names in the agent workload table also link to that agent's tickets.

**No chart library is used.** A bar is an element whose width is `count / largest * 100%`. The code is in
`BarList.jsx` and `VolumeChart.jsx`, with styles in `charts.css`.

**Why bars instead of the ring chart in the reference design?** A check of those colours showed that some
slices look almost the same to people with colour blindness. Bars with a written name and number don't
depend on colour, and lengths are easier to compare than slices.

**Days without tickets** are filled with zero on the server. The database returns only days that have
tickets, and leaving gaps out would make the chart misleading.

## Search and filters

| Page | Options |
|---|---|
| Ticket lists | Text or reference, status, priority, category, sort order |
| All tickets (admin) | The same, plus assigned agent |
| User management | Name or email, role, active or inactive |

A ticket's short reference, such as `#0F09A1`, is the last six characters of its id. Searching for one now
finds the ticket.

### Filters live in the address

Choosing "Open" changes the address to `/tickets?status=Open`. So refresh, the back button, bookmarks and
shared links all work, and the charts can link straight to a filtered list.

1. `FilterBar` calls `setFilter('status', 'Open')`.
2. `useListParams` writes it to the address and returns to page 1.
3. The address changes, so React draws the page again with new `params`.
4. `useFetch` sees a new function and requests the new list.
5. The old list stays visible, slightly dimmed, until the new one arrives.

Anyone can type anything into an address, so `useListParams` ignores values it doesn't know. The server
checks them again.

Agents can't widen their list this way. `AssignedTickets` passes `fixedParams`, which always override the
address, and the server limits what they can see in any case.

## Edge cases

| Situation | What happens |
|---|---|
| Nothing matches the filters | The page says so and offers "Show all tickets" |
| Page number past the end | The page offers "Go to the first page" |
| Invalid filter in the address | It is ignored |
| Server unavailable | An error with "Try again" |
| A component crashes | `ErrorBoundary` shows a message and a reload button |
| Opening a ticket from far down a list | The new page starts at the top |

## New and changed files

| File | Job |
|---|---|
| `frontend/src/hooks/useListParams.js` | Filters and page number in the address (replaces `usePageParam`) |
| `frontend/src/components/common/FilterBar.jsx`, `SearchBox.jsx` | The controls above a list |
| `frontend/src/components/common/PagedList.jsx` | One page of results, or the reason there are none |
| `frontend/src/components/common/ErrorBoundary.jsx` | Catches crashes |
| `frontend/src/components/dashboard/BarList.jsx`, `VolumeChart.jsx` | The charts |
| `backend/src/services/dashboardService.js` | Category counts and daily volume |
| `backend/src/services/ticketService.js` | Search by reference |

## A bug worth knowing about

While testing in Chrome, moving between pages crashed the app, although every automated test had passed.

- **Cause:** `useEffect(() => window.scrollTo(0, 0))` returns whatever `scrollTo` returns. In current Chrome
  that is a promise. React expects a cleanup function and tried to call it.
- **Fix:** braces around the body, so the effect returns nothing.
- **Why the tests missed it:** they run in jsdom, a simulated browser whose `scrollTo` returned nothing.
  The test setup now returns a promise too, so the tests would catch it.

The lesson: automated tests don't replace trying the app in a real browser.

## Tests

130 tests pass: 86 backend and 44 frontend.

| New or extended | What it proves |
|---|---|
| `backend/tests/usersAndDashboard.test.js` | Category counts, 14 days of volume, older tickets left out |
| `backend/tests/tickets.test.js` | Search by reference |
| `frontend/src/tests/lists.test.jsx` (11) | Filters, clearing, empty pages, retry, user management |
| `frontend/src/tests/dashboards.test.jsx` (4) | Each role's dashboard, chart links, crash screen |
| `frontend/src/tests/apiClient.test.js` (4) | Error messages, end of session, long conversations |

The Chrome walkthrough from Phase 4 was repeated with the new filters, chart links and back button.

## Try it yourself

1. Log in as `admin@example.com` and select "In Progress" in "Tickets by status".
2. Add a priority filter, then press the browser's back button. Only the priority filter should disappear.
3. Copy a reference such as `#5CA3EF` from a ticket and search for it.
4. Open `/tickets?page=99`, then `/tickets?status=Nonsense`.

## Known limitations

- "Tickets created" counts days in UTC. In India, a ticket created before 5:30 AM counts towards the
  previous day.
- Searching happens when you press Enter or the search button, not while typing.
- Dashboard numbers update when the page is opened, not live.

## Questions an interviewer might ask

**Why keep filters in the address instead of in state?** State is lost on refresh and can't be shared. The
address also makes the back button work without extra code.

**Why filter on the server instead of in the browser?** The browser only has one page of results. It can't
filter tickets it hasn't received, and sending all of them would be slow.

**What does an error boundary not catch?** Errors in event handlers and requests. Those are handled by
`useAction`, `useForm` and `useFetch`.

**Why escape the search text?** Characters such as `.` and `*` have a special meaning in a regular
expression. Escaping makes them ordinary text and prevents deliberately slow patterns.
