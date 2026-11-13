# Frontend

**DBMS · Frontend.** The React apps do not talk to MongoDB directly, but they still make database decisions: what to keep locally, how to page through results, and how the shape of the API's data drives the UI.

## Client-side storage as a tiny database

| Key in `localStorage` | Written by | Read by | Notes |
|---|---|---|---|
| `token` | Login, `authFetch` refresh | Every protected call | Access JWT. |
| `user` | Login | Navbar, dashboard, QR generator | The **whole** user document returned by login, including the password hash. Store only `{ _id, fullname, role }`. |
| `searchHistory` | `Search*.jsx` | Search dropdown | Array of past terms; capped manually. |
| `chatMessages` | `Chat.jsx` | `Chat.jsx` | The "chat" is local-only: messages never reach a server or a doctor. |
| `selectedState_${user.id}` | `DropDown.jsx` | `DropDown.jsx` | Meant as a key-per-user namespace, but the stored user has `_id`, not `id`, so every user shares `selectedState_undefined`. |

`localStorage` has no schema, no transactions and no expiry; values are strings (`JSON.stringify`). Treat it as a cache that can be wiped at any moment.

## Pagination from the client's side

`DoctorSearch.jsx` asks for `page` and `limit=15`, appends the new rows, and stops when `page >= totalPages`:

```js title="src/components/Pages/DoctorSearch.jsx (condensed)" principle="Offset pagination + infinite scroll"
const { data } = await axios.get(`${API}/api/doctors/doctors`, { params: { page, limit: 15, search, city, specialization, language } });
setDoctors(prev => append ? [...prev, ...data.doctors] : data.doctors);
setHasMore(page < data.totalPages);
```

**Offset pagination problem:** if a doctor is added while the patient scrolls, every later page shifts by one row; the patient sees a duplicate or misses one. **Cursor pagination** ("give me 15 after id X") avoids that and is faster on the server.

## Reading denormalised vs referenced data

- `GET /api/user/dashboard/appointments` returns a **view**: `{ doctorName, date, time: "10:00 - 10:30", status, visitedFor }`. The UI renders it directly.
- `GET /api/appointments/user` returns raw documents with `doctor` populated (`fullname specialization`). The UI must know the schema.

Views make the frontend simpler and let the backend change its schema freely; raw documents leak the schema into the UI.

## Consistency the user can see

- After booking, the slot list is not re-fetched, so the slot still shows "available" until the date is changed. Re-fetching after a successful `POST` (or marking it "mine" optimistically) keeps the screen consistent with the database.
- After a story is submitted, the page prepends `data.story` locally: an **optimistic** insert that matches what the server stored.

## Dates as data

The date picker produces a local `Date`; the app sends `dayjs(date).format("YYYY-MM-DD")`, a time-zone-free calendar date. That is the right wire format for "a day". The API turns it into a UTC midnight `Date` for storage.
