# Express backend

**OOPs · Express backend.** The API is written in plain functions and ES modules, with Mongoose supplying the classes. This page maps OOP ideas to the code, then shows the refactor to a layered, testable design.

## Classes you already use

| Class | What it is | Example |
|---|---|---|
| `mongoose.Schema` | The type definition: fields, types, enums, defaults | `appointmentSchema` with `status: { enum: [...] }` |
| `mongoose.model("Appointments", schema)` | A **class** generated from the schema | `new Appointment({...})` creates an instance |
| Document instance | An object with data + behaviour (`save`, `validate`, `toJSON`) | `appointment.status = "accepted"; await appointment.save()` |
| Static methods on the model | Class-level methods | `Appointment.find`, `Doctor.findById` |
| `express.Router()` | An object that groups routes and middleware | `router.post('/request', verifyToken, requestAppointment)` |

## The four pillars in the API

- **Encapsulation** — *partly*. Each controller owns its logic, but models expose every field to anyone: `login` returns `password` and `refreshToken`, and `updateDoctorProfile` accepts any field from `req.body` (a patient could not, but a doctor can set their own `ratings`). Fix with a schema-level `toJSON` transform and an allow-list.
- **Abstraction** — `verifyToken` hides JWT parsing: controllers just read `req.user.id`.
- **Inheritance** — not used. Users and Doctors repeat `fullname`, `email`, `password`, `phone`, `DOB`, `refreshToken`. Mongoose **discriminators** (a base `Account` schema with `Patient` and `Doctor` children in one collection) are the inheritance option; two separate schemas with a shared plugin is the composition option.
- **Polymorphism** — `const Model = role === "doctor" ? Doctors : Users;` then `Model.findOne(...)`. Both classes answer the same messages, so the login code works for either.

## Patterns in the request pipeline

```mermaid
flowchart LR
  Q(["request"]) --> CP["cookieParser<br/>decorates req.cookies"]
  CP --> J["express.json<br/>decorates req.body"]
  J --> C{"cors<br/>may reject"}
  C --> R["router<br/>front controller:<br/>picks the handler"]
  R --> V{"verifyToken<br/>may reject,<br/>decorates req.user"}
  V --> M{"multer<br/>may reject,<br/>decorates req.file"}
  M --> H["controller<br/>handles and responds"]
```

That is the **chain of responsibility**: each link handles the request or passes it on. Each middleware also acts as a **decorator** on `req`.

## The refactor: layers with single responsibilities

```js title="services/BookingService.js (proposed)" principle="Business rules in one class; controllers only translate HTTP"
export class BookingService {
  constructor({ appointments, doctors, clock }) {
    this.appointments = appointments; // repository
    this.doctors = doctors;           // repository
    this.clock = clock;               // injectable "now" for tests
  }

  async request({ userId, doctorId, date, startTime, visitingFor }) {
    const doctor = await this.doctors.byId(doctorId);
    if (!doctor) throw new NotFound("Doctor not found");
    const day = doctor.dayAvailability(date);          // method on the model
    if (!day?.hasSlot(startTime)) throw new BadRequest("Not a valid slot");
    if (this.clock.today() > date) throw new BadRequest("Past date");
    return this.appointments.createPending({ userId, doctorId, date, startTime, endTime: day.endOf(startTime), visitingFor });
  }

  async accept({ doctorId, appointmentId }) {
    // atomic: only succeeds if still pending AND no other accepted booking holds the slot (unique index)
    return this.appointments.transition(appointmentId, { from: "pending", to: "accepted", doctorId });
  }
}
```

What changes:

| Before | After |
|---|---|
| Controller reads DB, applies rules, formats response | Controller parses HTTP → calls service → maps result/errors to status codes |
| `new Date()` scattered (and frozen at module load in stories) | `clock` injected: one source of "now", trivially faked in tests |
| `res.status(400).json(...)` strings everywhere | Typed errors (`NotFound`, `BadRequest`, `Conflict`) mapped once in the error handler |
| State changes by assignment (`appointment.status = ...`) | `transition(from, to)` enforces the state machine |

## SOLID check

| Principle | Today | With the refactor |
|---|---|---|
| Single responsibility | Controllers do HTTP + rules + DB | Each layer has one job |
| Open/closed | Adding "cancelled" means editing every controller | Add a transition to the state table |
| Liskov | `Users` and `Doctors` both work in `login` | Same, now formalised by a shared base |
| Interface segregation | Routes import whole controllers | Services expose small methods |
| Dependency inversion | Controllers import Mongoose models directly | Services depend on repository interfaces; tests pass in-memory fakes |
