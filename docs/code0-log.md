# Code0 activity log

The assessment asks for 3 to 5 real activities. Fill this in yourself as you use Code0, and save a
screenshot each time. Nothing here is filled in for you, because it must describe what really happened.

**Suggestion for Phase 2:** ask Code0, "Explain how a request to /api/health travels through this
project." Compare the answer with the code itself.

**Suggestion for Phase 3:** ask Code0, "Can any role see or change a ticket it should not? Check
ticketPolicy.js and ticketService.js." Test whatever it claims with curl or a new test before accepting it.

**Suggestion for Phase 4:** pick one small component, such as `Pagination.jsx`, and ask Code0 to improve it or
explain it line by line. Keep only the changes you understand, then run `npm test` in `frontend/`.

**Suggestion for Phase 5:** ask Code0 which cases the tests in `frontend/src/tests/lists.test.jsx` miss. Write one
of the tests it suggests yourself, and check that it fails when you break the code on purpose.

**Suggestion for Phase 6:** ask Code0 to find an input that makes the API return a 500 error. Try each of its ideas
before you believe it.

**Suggestion for Phase 7:** ask Code0, "Can a customer find out that an internal note exists?" Follow its answer
through `commentService.js` and check it yourself.

## Activity 1

- **Date and phase:** December 2026, security testing
- **Task:** Check who can see or change which tickets, and add the missing security tests.
- **What I asked Code0:** [add your prompt, in your own words or copied from the chat "Investigate SupportDesk bug
  across layers"]
- **How it helped:** It traced a request from the frontend through the route, middleware and service to the database
  query, and reported that one customer gets "not found" for another's ticket. It made a prioritised test plan,
  compared six scenarios with the existing tests, and added four tests to `backend/tests/tickets.test.js`, asking for
  permission before writing.
- **What I verified myself, and how:** I ran the ticket tests: 48 passed and 4 failed. After declaring the missing
  variable, the whole backend suite passed (119 of 119).
- **Anything wrong or missing in its answer:** The four new tests used `url` without declaring it, so all of them
  failed with `ReferenceError`. Code0's edit to fix this showed "no match to replace". Declaring `let url;` in the
  `security` block fixed it.
- **Final outcome:** Four security tests kept and passing.
- **Screenshots:** [investigation](screenshots/code0-investigation.png), [test plan](screenshots/code0-test-plan.png),
  [coverage](screenshots/code0-coverage.png), [approval](screenshots/code0-approval.png),
  [attempted fix](screenshots/code0-url-fix.png)

Copy this block for each new activity.
