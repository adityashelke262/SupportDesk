# Manual testing

Start both servers with fresh sample data. Use two browser windows, one of them private, to be two people at
once. Every sample account uses the password `Password123!`.

`npm run seed:reset` gives you fresh data, but it **deletes every user, ticket and comment** in the database.

## Accounts

| # | Steps | Expected |
|---|---|---|
| 1 | Open `/tickets` while logged out | Login page; after logging in, the ticket list opens |
| 2 | Log in with a wrong password | "Incorrect email or password" |
| 3 | Register with the password `password` | "Must contain a letter and a number" |
| 4 | Register with an email that already exists | "That email is already in use" |
| 5 | Log out, then open `/tickets` | Login page |

## Customer (`customer1@example.com`)

| # | Steps | Expected |
|---|---|---|
| 6 | Create a ticket with the title "Hi" | A message under the title; nothing is created |
| 7 | Create a valid ticket | It opens with the status Open |
| 8 | Edit its description | The new text is shown |
| 9 | Open the address of another customer's ticket | "Ticket not found" |
| 10 | Open `/users` | "Page not found" |

## Administrator (`admin@example.com`)

| # | Steps | Expected |
|---|---|---|
| 11 | Assign the new ticket to Priya Nair | The activity list records it |
| 12 | Select "In Progress" in the status chart | Only tickets in progress are listed |
| 13 | Search for a ticket's reference, such as `#5CA3EF` | Only that ticket is listed |
| 14 | Delete a ticket, then cancel | Nothing is deleted |
| 15 | Deactivate Sam Whitfield while Sam is logged in elsewhere | Sam's next action leads to the login page |
| 16 | Activate Sam again | Sam can log in |

## Agent (`agent1@example.com`)

| # | Steps | Expected |
|---|---|---|
| 17 | Open an unassigned ticket | It can be read, but there are no actions or reply box |
| 18 | On the ticket from step 11: start work, reply, mark as resolved | Each change appears at once |
| 19 | As the customer, reload and reopen the ticket | Its status is Open again |
| 20 | Close a resolved ticket | The reply box disappears |

## Problems

| # | Steps | Expected |
|---|---|---|
| 21 | Stop the backend and reload a page | An error with "Try again", which works once the backend is back |
| 22 | Open `/tickets?page=99` | An offer to go to the first page |
| 23 | Make the window as narrow as a phone | The sidebar becomes a drawer and tables become cards |
