# 01 · JavaScript

Core JavaScript questions, each answered with where it shows up in Mediconnect.

## Event loop and async

| Question | Answer | In Mediconnect |
|---|---|---|
| What does `await` do? | Pauses the async function until the promise settles, returning control to the event loop; the rest runs as a microtask. | Every controller: `await Doctor.findById(...)` lets other requests run meanwhile. |
| Microtask vs macrotask? | Promise callbacks (microtasks) run after the current task and before the next timer/IO callback (macrotask). | `await res.json()` continuations run before the next `setInterval` tick in `QrCodeGenerator`. |
| Why can `async` code still race? | Each `await` is a point where other code runs; shared state can change in between. | Booking's check-then-insert ([details](../booking-engine/03-concurrency-and-double-booking.md)). |
| `Promise.all` vs `allSettled`? | `all` rejects on the first failure; `allSettled` waits for all and reports each. | Doctor profile fetches doctor and stories in parallel; `allSettled` would let the page render even if stories fail. |
| How do you cancel a fetch? | `AbortController`; pass `signal` and call `abort()`. | Fix for out-of-order search results while typing. |

## Closures, scope and `this`

- **Closure:** a function remembers the variables of the scope it was created in. `useCallback(node => {...}, [loading, hasMore])` in `DoctorSearch` closes over `loading` and `hasMore`; the dependency array keeps the closure fresh.
- **Stale closure bug:** a callback that captured an old state value. Fix with dependencies, functional `setState(prev => ...)`, or a ref.
- **Module-level state is a closure too:** `storyController.js` captures `now` once when the module loads — the frozen-clock bug.
- **`this`:** arrow functions do not bind their own `this`; controllers are plain functions, so `this` never matters there.

## Types and values

| Question | Answer | Example |
|---|---|---|
| `==` vs `===`? | `===` compares without coercion. Use it. | `appointment.doctor.toString() !== doctorId` compares two strings. |
| Why `.toString()` on ObjectIds? | ObjectIds are objects; two equal ids are different objects, so `===` fails. | Ownership checks in `respondToAppointment`. |
| What is `undefined` vs a `ReferenceError`? | Reading a declared-but-unset variable gives `undefined`; reading an undeclared name throws. | `RequestingFor` in `handleSubmitStory` throws a `ReferenceError`. |
| Spread vs mutate? | `[...prev, ...next]` creates a new array (React sees a change); `push` mutates. | Infinite scroll appends with spread. |
| Dates? | `new Date("YYYY-MM-DD")` is UTC midnight; `toLocaleString` uses the runtime's zone. | Weekday detection in slot generation. |

## Modules

The API uses **ES modules** (`"type": "module"`): `import`/`export`, top-level `await` allowed, file extensions required (`'./routes/authRoutes.js'`). Imports are evaluated once, so module-level code (like the frozen `now`) runs once per process.

## Coding warm-ups (Mediconnect-flavoured)

1. Write `generateTimeSlots(start, end, interval)` that never overruns `end` and rejects `interval <= 0`.
2. Write `debounce(fn, ms)` and use it for the search box.
3. Given accepted appointments, return a map `startTime → userId` in O(n).
4. Implement `escapeRegex(s)` for safe `$regex` search.
5. Implement `retryOnce(fetcher, refresh)` — the core of `authFetch` — with a guard against refresh loops.
