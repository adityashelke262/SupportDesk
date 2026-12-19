# Phase 7: Enhancement

The application worked, but it looked plain and stopped at basic ticket handling. This phase gave it a new design
and the tools a support team uses every day. It was built on the `enhancement` branch and then merged; the simpler
version from Phase 6 is commit `07bccb2`.

No packages were added. Charts, the board and the themes are written with React and CSS.

## What was added

| Area | What people can do now |
|---|---|
| Design | Light and dark themes, grouped navigation, a top bar with search, notifications and "Create ticket" |
| Service levels | Every ticket has deadlines for the first reply and the resolution. Administrators set the targets |
| Internal notes | Staff talk to each other inside a ticket. Customers never see it |
| Dashboard and analytics | Trends, resolution rate, response times, deadlines met, agent performance, for 7 to 90 days |
| Board | Move tickets between statuses by dragging, or with a menu |
| Ticket page | Three columns: details, conversation, actions |
| Ready-made lists | Unassigned, Priority queue, Resolved, Closed |
| Quick assign | Administrators assign a ticket without opening it |
| Notifications | Who did what, with a count of unread ones |
| Activity | One list of every change and reply |
| Staff tickets | Agents and administrators record a ticket for a customer, for example after a phone call |
| Settings | Name, password and theme |

## Where the code is

| File | Job |
|---|---|
| `backend/src/services/slaService.js` | Calculates deadlines |
| `backend/src/services/commentService.js` | Saves replies and notes, and hides notes from customers |
| `backend/src/services/analyticsService.js` | Every figure on the dashboard and analytics page |
| `backend/src/services/activityService.js` | Merges changes and replies into one list |
| `backend/src/services/notificationService.js` | Creates and reads notifications |
| `frontend/src/pages/Board.jsx` | The board |
| `frontend/src/pages/SavedView.jsx` | Settings for the four ready-made lists |
| `frontend/src/components/dashboard/TrendChart.jsx` | The line chart |
| `frontend/src/components/dashboard/StatusDonut.jsx` | The status ring |
| `frontend/src/utils/sla.js` | Turns a deadline into "Due in 3h" or "Overdue by 2h" |
| `frontend/src/context/ThemeProvider.jsx` | Light and dark theme |
| `frontend/src/styles/tokens.css` | Every colour, for both themes |

## How service levels work

A service level agreement (SLA) is a promise about time: "we answer critical requests within one hour".

A ticket stores four dates:

| Field | Meaning |
|---|---|
| `firstResponseDueAt` | When the first reply from staff is due |
| `resolutionDueAt` | When the ticket must be resolved |
| `firstRespondedAt` | When staff first replied |
| `dueAt` | Whichever deadline comes next, or `null` when nothing is due |

What changes them:

1. **Creating** a ticket reads the target of its priority and calculates both deadlines.
2. The **first public staff reply** sets `firstRespondedAt`. From then on, `dueAt` is the resolution deadline. A
   customer reply or an internal note doesn't count.
3. A **new priority** recalculates both deadlines from the same starting point.
4. **Resolving** sets `dueAt` to `null`.
5. **Reopening** starts the resolution time again.

**Why store `dueAt` if it can be calculated?** "Which tickets are overdue?" becomes one simple question that an index
can answer: `dueAt` is earlier than now. Otherwise the database would calculate it for every ticket each time.

**Why don't old tickets change when a target changes?** A deadline is a promise already made. Recalculating would also
rewrite the statistics of past months.

## Why hiding a note is harder than it looks

Hiding a note in React wouldn't be enough, because anyone can read the API response in the browser's developer tools.
So the database query leaves notes out for customers: `{ isInternal: { $ne: true } }`.

But a note can reveal itself in other ways, and each needed its own solution:

| Possible clue | Solution |
|---|---|
| The total says 3 comments while 2 are shown | The same filter is used for counting |
| The ticket's "updated" time changes | A note doesn't touch the ticket |
| The customer gets a notification | Only staff are notified about notes |
| The activity list mentions it | Notes appear only in the staff list |

`backend/tests/notesAndNotifications.test.js` checks all of these.

## How the figures are calculated

| Figure | Meaning |
|---|---|
| Total or created | Tickets opened in the period |
| Resolution rate | Share of those that are resolved or closed by now |
| Average first response | From creation to the first staff reply, only for tickets that have one |
| Average resolution | From creation to resolved, for tickets resolved in the period |
| On time | Share of resolved tickets that met their resolution deadline |
| Unassigned and overdue | This moment, whatever period is chosen |

When nothing can be calculated, the page shows "–". Showing 0% would claim something false.

The dashboard first compared the resolution rate with the previous period. That was removed: older tickets have had
more time to be resolved, so the newest period would always look worse. A correct calculation can still mislead.

All of this happens in MongoDB with **aggregation**: a list of steps such as "keep these tickets, group them by agent,
calculate the average". The server receives a few numbers instead of thousands of tickets.

## The board

`Board.jsx` asks for each column separately, so many closed tickets can't push out the active ones.

When a card is dropped:

1. The card moves on the screen at once. This is called an **optimistic update**.
2. The server is asked to save the change.
3. The columns are loaded again. If the server refused, the card returns and a message explains why.

The columns a card may move to come from `ticketPermissions.js`, the same rules as the buttons on the ticket page.
The server checks them again, because the browser can't be trusted.

Dragging is impossible for many people, for example with a keyboard or a screen reader. That's why every card also
has a "Move to" menu.

## The themes

Components never contain a colour. They use names such as `var(--color-surface)`. The dark theme only gives those
names other values, under `:root[data-theme='dark']`.

`public/theme.js` runs before the page is drawn. Without it, a dark page would flash white while React starts.

Every text and background pair was measured against the accessibility minimum of 4.5 to 1. The chart colours were
checked with a tool that simulates colour blindness. It found that the first choice for "Closed" looked too much like
"Open" where the ring closes, so "Closed" became grey. The numbers are also written next to the ring, so nothing
depends on colour alone.

## Changes to existing behaviour

| Before | Now |
|---|---|
| Only customers could create tickets | Staff can too, but must name the customer with `customerId` |
| "Unassigned" counted every ticket without an agent | It counts only open and in-progress tickets |
| Editing a title left no trace | The history records which fields were edited |
| The administrator dashboard used `/api/dashboard/stats` | It uses `/api/analytics`. The old address still works |

## New API options

`GET /api/tickets` also accepts:

| Option | Meaning |
|---|---|
| `queue` | `active`, `urgent` (active with high or critical priority) or `overdue` |
| `from` and `to` | Creation dates such as `2026-12-01`. Give both |
| `sort=due` | Next deadline first. Leaves out finished tickets |

`GET /api/analytics?from=2026-12-01&to=2026-12-14` covers the last 30 days when no dates are given.

## Sample data

`npm run seed:reset` creates 8 people, 40 tickets over 30 days, 44 replies and notes, and their notifications.
Deadlines are calculated by the same code as in the application. Some were missed on purpose, so the charts have
something to show.

Times are relative to the moment you run it. After a day, more sample tickets are overdue, so reset shortly before
a demonstration.

## How it was tested

| Check | Result |
|---|---|
| Automated tests | 115 backend and 66 frontend tests pass |
| Clean copy | Installed with `npm ci`, linted, tested and built |
| Chrome, as all three roles | 20 steps, including real dragging, the hidden note, notifications and a password change |
| Hostile requests, server in production mode | All refused or handled safely, including attempts to read notes |
| Every page for administrators, main pages for other roles | No console errors and no sideways scrolling, also at phone width on the main pages |

One weakness appeared while writing tests: the service level panel crashed when a ticket had only one of its two
deadlines. It now leaves out the missing one.

## What to study first

1. `slaService.js`: short, and the rules are easy to explain
2. `commentService.js`: how a note stays hidden
3. `summariseCreated` in `analyticsService.js`: your example of an aggregation
4. `Board.jsx`: what happens when a card is dropped

## Questions an interviewer might ask

**How do you know a customer can't see internal notes?** The filter is in the database query, not in the page. A test
logs in as the customer, requests every address they can use, and searches the answers for the note.

**Why are notifications in their own collection?** They belong to a person, not a ticket. One event can create
several, each with its own "read" state, and MongoDB deletes them after 90 days by itself.

**What happens if saving a notification fails?** The reply is already saved, so the user shouldn't see an error. The
failure is written to the server log.

**Why check for new notifications every minute instead of using WebSockets?** It is much simpler and good enough for
this size. The cost is a delay of up to a minute. WebSockets would be the next step for a busy team.

**How does changing a password end other sessions?** A login token contains the time it was created. The server
refuses tokens older than the last password change.

**Why no chart library?** Two simple charts didn't justify the extra download, and writing them allowed keyboard
control. For many chart types, a library would be the better choice.
