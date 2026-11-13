# Data model and database

The MongoDB data model from an architect's view: aggregates, access patterns, indexes and the migration to a model that guarantees its own rules. The syllabus page [DBMS · Express backend](../syllabus/04-core-cse/dbms/02-express-backend.md) has the full field list and ER diagram.

## Aggregates

| Aggregate | Root | Owns (embedded) | References |
|---|---|---|---|
| Patient | `Users` | documents → access entries | appointments (ids) |
| Doctor | `Doctors` | availability → time ranges | appointments (ids), stories (ids), sharedDocuments (ids) |
| Appointment | `Appointments` | — | user, doctor |
| Story | `Stories` | — | user, doctor |

An aggregate is what one write should change atomically. MongoDB guarantees atomicity **per document**, so anything inside one aggregate is safe; anything across aggregates (booking writes three) is not, without a transaction.

## Access patterns → indexes

| Access pattern | Frequency | Index |
|---|---|---|
| Doctor search by text + city + specialization + language | Very high | Atlas Search index on name, description, specialization, degrees; or `text` index + `{ city: 1, specialization: 1 }` |
| Slots: accepted appointments for doctor + date | High | `{ doctor: 1, date: 1, status: 1 }` |
| **No double booking** | Every accept | Partial unique `{ doctor: 1, date: 1, startTime: 1 }` where `status: "accepted"` |
| Patient's appointments, newest first | Medium | `{ user: 1, createdAt: -1 }` |
| Doctor's pending requests | Medium | `{ doctor: 1, status: 1, date: 1 }` |
| Doctor's stories, newest first | Medium | `{ doctor: 1, submittedAt: -1 }` |
| **One story per patient per doctor** | Every submit | Unique `{ user: 1, doctor: 1 }` |
| Login by email | Medium | Unique `{ email: 1 }` (exists) |

## Target model changes

1. **Appointments get instants.** Add `startsAt` and `endsAt` (UTC `Date`) next to the display strings. Range queries ("today", "past visits") become simple and time-zone safe.
2. **Records move to their own collection.** `Records { patient, file (private id), author, createdAt }` and `RecordAccess { record, doctor, expiresAt, grantedAt }` with indexes on `{ doctor: 1, expiresAt: 1 }`. "Shared with me" becomes one indexed query, and a TTL index can delete expired grants.
3. **Drop duplicated arrays.** Remove `Users.appointments`, `Doctors.appointments`, `Doctors.stories`; query by field instead.
4. **Base account schema.** A shared plugin for `fullname`, `email`, `password`, `refreshToken` with a `toJSON` that strips secrets.
5. **Doctor time zone.** `Doctors.timeZone = "Asia/Kolkata"` used for slot generation.

## Migration plan (zero downtime)

| Step | Change | Safe because |
|---|---|---|
| 1 | Add new indexes in the background (`createIndex`) | Reads/writes continue |
| 2 | Before the unique index, find and resolve existing duplicate accepted bookings | The index build would fail otherwise |
| 3 | Dual-write `startsAt`/`endsAt` on new appointments; backfill old ones with a script | Old readers still use strings |
| 4 | Switch readers to instants | Both fields exist |
| 5 | Create `Records` / `RecordAccess`; copy embedded documents; dual-write | Old UI still reads embedded |
| 6 | Switch readers; stop writing embedded; remove later | Rollback = switch readers back |

## Consistency and backups

- Use **majority write concern** for bookings and grants so an acknowledged write survives a primary failover.
- Turn on Atlas continuous backup (point-in-time) once real records exist; test a restore into a staging cluster every quarter.
- Medical data retention: keep records as long as the law and the patient require; implement deletion on request (DPDP) as a hard delete of the file plus a tombstone in the audit log.
