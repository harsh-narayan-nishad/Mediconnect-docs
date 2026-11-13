# Architecture

How Mediconnect is put together: three codebases, one API, one database, and the services around them. Written the way you would explain it in a system-design or architecture interview: what exists, why, and what it costs.

## Documents

- [Folder and component map](01-folder-and-component-map.md) — every folder in the three repos and what lives there
- [Data flows](02-data-flows.md) — sign-in, search, booking, upload, QR and video, step by step
- [Design patterns and trade-offs](03-design-patterns-and-trade-offs.md) — the patterns in use and the alternatives not taken
- [Data model and database](04-data-model-and-database.md) — collections, indexes, consistency
- [Scaling to millions](05-scaling-to-millions.md) — what breaks first and the path from one instance to many

## The system in one picture

```mermaid
flowchart TB
  subgraph Browser
    PA[Patient app\nReact 18 + Vite\nHashRouter]
    DA[Doctor app\nReact 18 + TS + Vite\nBrowserRouter]
  end
  PA -- JSON / Bearer --> API
  DA -- JSON / Bearer --> API
  subgraph Render
    API[Express 4 API\nroutes → middleware → controllers → Mongoose]
  end
  API --> DB[(MongoDB Atlas\nUsers · Doctors · Appointments · Stories)]
  API --> CL[(Cloudinary\nmedical files)]
  PA -. WebRTC .- ZG[ZEGOCLOUD]
  PA -. file links .-> CL
```

## Principles the design follows (and where it does not yet)

| Principle | Followed by | Not yet |
|---|---|---|
| One source of truth for rules | All rules live in the API | Some rules live only in the UI (e.g. "Search box cannot be empty") — fine for UX, but the API must also check |
| Stateless servers | Sessions are JWTs, no server memory | Story "now" is module state |
| Least privilege | Ownership checks on appointment responses | Public routes return full documents; any doctor can upload to any patient |
| Database guarantees invariants | Unique email | Slot and story uniqueness are code checks |
| Fail loudly | `400`/`403`/`404` with messages | Errors are swallowed into `console.error` in many components |
