# Frontend

**OOPs · Frontend.** React code is mostly functions, not classes, but the object-oriented ideas are all there: encapsulation in components, composition over inheritance, polymorphism through props, and interfaces in the doctor app's TypeScript.

## The four pillars in the UI

| Pillar | Where it shows up in Mediconnect |
|---|---|
| **Encapsulation** | `DoctorProfile` keeps `slots`, `selectedSlot`, `showDialog` and `loading` private in `useState`; the parent only passes the route `id`. |
| **Abstraction** | `authFetch(url, options)` hides the token header, the 401 → refresh → retry dance, and the redirect to login. Callers see "a fetch that is logged in". |
| **Inheritance → composition** | Nothing extends a base component. `Card`, `Dialog`, `Tabs`, `Calendar`, `Button` (shadcn/Radix) are composed into pages. |
| **Polymorphism** | `Button` takes `variant` (`default`, `destructive`, `outline` …) and renders different classes through `class-variance-authority`; the toast takes `variant: "destructive"`. Same interface, different behaviour. |

## Design patterns you can point at

- **Compound components:** `<Dialog><DialogTrigger/><DialogContent><DialogHeader/><DialogFooter/></DialogContent></Dialog>` — the parts share state through context, like an object with collaborating inner classes.
- **Observer:** `IntersectionObserver` notifies the search page when the last card is visible; `useToast` is a tiny pub/sub store that `Toaster` subscribes to.
- **Adapter:** `authFetch` adapts the plain `fetch` API to "authenticated fetch"; the API's `getUserAppointments` adapts raw documents into a view (`doctorName`, `time`).
- **Singleton:** the `toast` store in `hooks/use-toast.js` is a module-level singleton shared by every component.
- **Higher-order wrapper:** `ThemeContext` and `SidebarContext` in the doctor app wrap the tree and inject state, like a decorator.

## Interfaces in the doctor app (TypeScript)

```ts title="src/components/MedicalData/RecentAppointments.tsx" principle="Type the data, not the widget"
interface Patient {
  id: number;
  name: string;
  age: number;
  condition: string;
  doctor: string;
  status: "Admitted" | "Discharged" | "Under Treatment";
  image: string;
}
```

The union type for `status` is a closed set, the same idea as an `enum` in Java. The API's appointment status is a different set (`pending | accepted | denied | completed`), which is a sign this widget still shows template data; sharing one `AppointmentStatus` type between API client and UI would make the mismatch a compile error.

## Where the design leaks

- **God component:** `DoctorsProfile.jsx` (~490 lines) fetches the doctor, the stories and the slots, books, submits stories and lays out tabs. Splitting it into `useDoctor(id)`, `useSlots(id, date)`, `useBooking()` hooks and smaller components gives each one a single responsibility.
- **Duplication:** three search components (`Search.jsx`, `Search2.jsx`, `Search3.jsx`) and two loaders repeat the same history logic. One component with props (`onSubmit`, `navigateTo`) is the polymorphic version.
- **Leaky state:** components read `JSON.parse(localStorage.getItem("user"))` directly in five places. An `AuthContext` with `user`, `login()`, `logout()` would encapsulate it in one object.
