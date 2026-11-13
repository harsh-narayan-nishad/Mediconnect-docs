# Frontend

**Operating systems · Frontend.** The browser is a small operating system: it schedules tasks on one main thread, manages memory per tab, and owns timers, storage and devices. This page shows where those ideas meet the patient and doctor apps.

## The main thread and the event loop

React rendering, click handlers and `fetch` callbacks all run on one thread. `await fetch(...)` does not block it: the network work happens elsewhere and the callback is queued when the response arrives.

| Task in Mediconnect | Queue it lands in | Effect |
|---|---|---|
| Click "Confirm appointment" | Task queue (input event) | Runs `handleConfirmAppointment` |
| `await res.json()` resolves | Microtask queue | Continues the async function before the next paint |
| `setState(...)` | Scheduled by React | Batched into one re-render |
| `IntersectionObserver` callback (infinite scroll) | Task queue | Bumps `page`, which triggers the next fetch |
| `setInterval(…, 10)` in `QrCodeGenerator` | Timer queue | Fires every 10 ms until `counter` reaches 1 |

### A long task in practice
`react-pdf` parses a PDF with pdf.js, which uses a **Web Worker** (a separate OS thread) so a large report does not freeze scrolling. Anything else heavy (say, compressing an image before upload) should also move to a worker.

## Timers and scheduling

- Browsers throttle timers in background tabs (≥ 1 s, often more). A countdown "your consultation starts in 5:00" must compute from `Date.now()` each tick, not count ticks.
- `QrCodeGenerator` uses a 10 ms interval guarded by a counter to create a single QR. A plain `useEffect` that builds it once is simpler and cannot loop if the guard is wrong.

## Memory

| Where | What it holds | Risk |
|---|---|---|
| React state | Doctor list grows by 15 per page (`[...prev, ...newDoctors]`) | A long scroll keeps hundreds of cards in memory and in the DOM; list virtualization keeps only visible rows. |
| `localStorage` (~5 MB per origin, synchronous) | `token`, `user` (the whole user object), `searchHistory`, `chatMessages`, per-user dropdown state | Synchronous I/O on the main thread; and the stored `user` currently includes the password hash. |
| Object URLs / canvases | QR canvas, PDF pages | Must be released (`URL.revokeObjectURL`) or they leak until the tab closes. |

## Processes, isolation and permissions

- Each site runs in its own renderer **process** (site isolation). The Netlify app cannot read Cloudinary's or ZEGOCLOUD's memory even when they share a tab.
- The video call asks for **camera and microphone**: the browser mediates device access the way an OS mediates hardware, with a permission prompt and an indicator.
- `localStorage` is shared by all tabs of the origin. Logging out in one tab removes `token`, but the other tab only notices on its next call (or via a `storage` event listener, which the app does not use yet).

## Concurrency bugs you can see in the UI

- **Stale responses:** typing "car" then "card" fires two searches; if the first answers last, the list shows "car" results under the "card" query. An `AbortController` per search, or ignoring out-of-order responses, fixes it.
- **Double submit:** the confirm button is disabled by `loading`, which prevents a double click from sending two bookings. The server must still be safe if two tabs do it.
