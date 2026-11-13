# 02 · React

React questions answered with the patient app (React 18, Vite, React Router 7, shadcn/ui) and the doctor app (React 18 + TypeScript).

## Hooks and effects

| Question | Answer | In Mediconnect |
|---|---|---|
| When does `useEffect` run? | After render commits; again when a dependency changes; cleanup runs before the next effect and on unmount. | `DoctorsProfile` re-fetches slots when `selectedDate` or `doctorId` changes. |
| Why do effects need cleanup? | To avoid leaks and updates after unmount (listeners, timers, observers). | `Chat.jsx` removes its `mousedown` listener; `QrCodeGenerator` clears its interval. |
| Race in effects? | Two fetches in flight; the slower, older one can overwrite newer state. | Search while typing. Fix: `AbortController` or an `ignore` flag in cleanup. |
| `useCallback` / `useRef`? | Stable function identity / a mutable box that survives renders without causing them. | `lastDoctorRef` callback ref + `observer` ref for infinite scroll. |
| Lifting state vs context? | Lift to the nearest common parent; use context for app-wide data. | The logged-in user is read from `localStorage` in five components — an `AuthContext` would be the clean version. |

## Rendering and performance

- **Lists:** stable `key`s (use `_id`, not the index) so React reuses rows when doctors are appended.
- **Long lists:** infinite scroll keeps adding DOM nodes; virtualization (`react-window`) renders only visible cards.
- **Avoid unnecessary requests:** debounce search input; don't fetch slots for a date that is in the past (the server returns `[]` anyway).
- **Code splitting:** `React.lazy` for the video page so the ZEGOCLOUD SDK is not in the main bundle.
- **Batching:** React 18 batches `setState` calls in async handlers, so `setLoading(false); setShowDialog(false)` render once.

## Forms and UX

- Controlled inputs (`value` + `onChange`) for sign-up; validation before submit (passwords match).
- Disable the submit button while `loading` to prevent double bookings from double clicks; the server still must be safe.
- Show server messages (`data.message`) in a toast instead of a generic "Something went wrong".

## Routing

| Question | Answer |
|---|---|
| HashRouter vs BrowserRouter? | Hash routes never hit the server, so static hosting needs no rewrites (patient app on Netlify). BrowserRouter gives clean URLs but needs a fallback to `index.html` (doctor app). |
| Passing data between routes? | URL params (`/doctors-page/:id`), query strings, or router state (`navigate('/doctor-search', { state: { searchTerm } })`). Router state is lost on reload; URL params are not. |
| Protected routes? | Wrap routes in a component that checks auth and redirects to `/login`. Mediconnect relies on API 401s instead. |

## Component design questions

1. *How would you split `DoctorsProfile.jsx` (≈ 490 lines)?* — `useDoctor(id)`, `useStories(id)`, `useSlots(id, date)`, `useBooking()` hooks; `<SlotPicker>`, `<StoryList>`, `<StoryForm>`, `<BookingDialog>` components.
2. *Three search components exist — how to merge?* — One `<SearchBox onSearch history navigateTo />`; history logic in a `useSearchHistory()` hook.
3. *How to type the API in the doctor app?* — Shared `Appointment`, `AppointmentStatus` types and a typed client; the template's `Patient` type then shows its mismatch at compile time.
