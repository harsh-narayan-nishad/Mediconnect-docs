# Doctor search & patient stories

How patients find a doctor (search, filters, infinite scroll), what a doctor profile shows, and how verified patient stories work.

## Search

### Entry points
- The home page hero search (`ui/Search.jsx`) saves the term to `searchHistory` (last 10) and navigates to `#/doctor-search` with the term in router state. The footer search (`ui/Search3.jsx`) navigates without passing the term, so the search page opens unfiltered.
- The search page (`DoctorSearch.jsx`) has four inputs: free text, **city**, **specialization**, **language**.

### Request

```text
GET /api/doctors/doctors?page=1&limit=15&search=cardio&city=pune&specialization=&language=hindi
```

### Server query (`getDoctors`)

| Input | MongoDB filter |
|---|---|
| `search` | `$or` of case-insensitive `$regex` on `fullname`, `description`, `specialization`, `doctorate`, `certification` |
| `city` | `city: { $regex, $options: "i" }` |
| `specialization` | `specialization: { $regex, $options: "i" }` |
| `language` | `languagesSpoken: { $regex, $options: "i" }` |
| `page`, `limit` | `.skip((page - 1) * limit).limit(limit)` plus `countDocuments` for `totalPages` |

All filters are ANDed. Regex on an array field matches if **any** element matches, so `language=hin` finds doctors who speak Hindi among other languages.

### Infinite scroll
Every change to a filter resets to page 1. When the last card enters the viewport, an `IntersectionObserver` bumps `page`; the next 15 doctors are appended until `page === totalPages`. Two loaders show state: a full-page skeleton for page 1 and a bottom spinner for later pages.

### Issues and fixes

| Issue | Effect | Fix |
|---|---|---|
| User input goes straight into `$regex` | `.*(a+)+$` style input can make a query very slow (ReDoS); `(` throws | Escape regex metacharacters, or use a `text` index |
| `doctorate` no longer exists (renamed `degrees`) | Degree search silently misses | Search `degrees` |
| Every keystroke triggers a request | Load + out-of-order results | 300 ms debounce + `AbortController` |
| Full documents returned | Password hashes and refresh tokens of every doctor are public | `.select("fullname specialization city fee ratings languagesSpoken photo")` |
| `skip` pagination | Slower with depth; rows shift if data changes | Cursor on `_id` |

## Doctor profile (`#/doctors-page/:id`)

Loads in parallel: `GET /api/doctors/doctors/:id` (with `stories` populated) and `GET /api/stories/doctor/:id`. Tabs show about, experience, fees, languages, slots (calendar + slot grid, see [Appointment booking](APPOINTMENT_BOOKING.md)) and stories.

## Patient stories

A story is a short review: `visitedFor`, `recommended` (yes/no) and free text.

### Rules (in `submitStory`)
1. The patient must have an **accepted** appointment with this doctor whose date is in the past, or today with `endTime` already passed.
2. Only **one** story per patient per doctor.
3. On success the story id is pushed into `Doctors.stories`.

`GET /api/stories/doctor/:doctorId` returns stories newest first, with the author's `fullname` and a human `timeAgo` ("2 days ago", via `moment`).

### Known issues

| Issue | Effect | Fix |
|---|---|---|
| `now` computed once at module load | "Past visit" is judged against the deploy time; new visits never qualify until a restart | Compute inside the handler |
| Date compared to a `"YYYY-MM-DD"` string | Mongoose casts it, but `endTime < currentTime` compares strings from a frozen clock | Store full instants (`startsAt`, `endsAt`) |
| `handleSubmitStory` sends `visitedFor: RequestingFor` (undefined) | Every submit throws in the browser and shows "Something went wrong" | Send `visitedFor` |
| One-story rule is check-then-insert | Two quick submits can create two stories | Unique index `{ user, doctor }` |
| `ratings` is a stored number nobody updates | Profile shows 0 stars | Derive from `recommended` share, or add a star rating to stories |
