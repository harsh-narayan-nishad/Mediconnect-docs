# Insights

What building Mediconnect taught, written as lessons you can reuse on the next project.

## 1. The database is the only honest referee

Every "check, then write" in the booking and story code is correct when one person clicks and wrong when two do. ==Rules that must never break belong in the database== (unique indexes, atomic updates, transactions); rules in code are suggestions.

## 2. Default responses leak

`res.json(user)` sends everything the document holds. The password hash and refresh token left the server not because someone chose to send them but because nobody chose not to. Make the safe shape the default: a `toJSON` transform, then explicit `select`s.

## 3. Healthcare makes every bug a privacy bug

In a shopping app, a public profile endpoint is a minor issue. Here it exposes a date of birth and a link to medical records. When the data is medical, review every public route with the question "what if a stranger guesses this id?"

## 4. Time zones are a requirement, not a detail

Slots, "today", "has the visit happened" and reminders all depend on *whose* clock. Store instants in UTC, store the doctor's zone, convert at the edges, and never compute "now" outside the request.

## 5. A template is not a product

The doctor app looks finished because the admin template ships charts and tables. Wiring the real data (appointments to accept, today's schedule) is where the value is. Measure progress by flows that work end to end, not screens that render.

## 6. One base URL, one fetch wrapper

Hard-coded hosts multiplied until sign-up pointed at a different backend from login. A single `VITE_API_URL` and one `authFetch` would have made that impossible.

## 7. Free tiers shape the UX

Render's sleep turns the first search of the morning into a 10-second spinner. Either pay for an always-on instance or design for it: a friendly "waking the server" state and a keep-warm ping during clinic hours.

## 8. Comments are not version control

Old schemas kept as comments above new ones made it hard to tell which fields are real (`doctorate` vs `degrees`, flat `startTime` vs `timeRanges`). Two of the bugs in [Challenges](05-challenges.md) come straight from that confusion.
