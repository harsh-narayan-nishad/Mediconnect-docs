# Express backend

**DBMS · Express backend.** How Mediconnect stores its data in MongoDB through Mongoose: the four collections, how they reference each other, the queries that run, and where integrity is (and is not) guaranteed.

## Collections

```mermaid
erDiagram
  USERS ||--o{ APPOINTMENTS : books
  DOCTORS ||--o{ APPOINTMENTS : receives
  USERS ||--o{ STORIES : writes
  DOCTORS ||--o{ STORIES : "is reviewed in"
  USERS {
    ObjectId _id
    string fullname
    string email "unique"
    string password "bcrypt hash"
    date DOB
    string gender "male|female|other"
    array documents "file, author, access[doctor, accessExpiry]"
    array appointments "ObjectId[] (duplicated)"
    string refreshToken
  }
  DOCTORS {
    ObjectId _id
    string fullname
    string email "unique"
    array specialization
    string city
    array languagesSpoken
    number fee
    array availability "day, timeRanges[start,end], slotInterval"
    array appointments "ObjectId[] (duplicated)"
    array stories "ObjectId[]"
    boolean concent
  }
  APPOINTMENTS {
    ObjectId user
    ObjectId doctor
    date date
    string startTime "HH:MM"
    string endTime "HH:MM"
    string status "pending|accepted|denied|completed"
    string reason
  }
  STORIES {
    ObjectId user
    ObjectId doctor
    string visitedFor
    boolean recommended
    string story
  }
```

## Embed or reference? The choices made

| Data | Choice | Why | Cost |
|---|---|---|---|
| Doctor availability | Embedded array in `Doctors` | Always read with the doctor; small and bounded (7 days). | Updating one day rewrites the array. |
| Patient documents + access list | Embedded in `Users` | One read gives the patient's whole record. | Unbounded growth; cannot index "documents shared with doctor X". |
| Appointments | Own collection, referenced | Queried by doctor, by user, by date; grows fast. | Needs indexes; `populate` costs a query. |
| `Users.appointments`, `Doctors.appointments` | Duplicate id arrays | Convenience for `populate('appointments')`. | Three writes per booking that can disagree; the `Appointments` collection already answers these queries. |

## The queries that matter

| Query | Code | Index it needs |
|---|---|---|
| Slots for a day | `Appointment.find({ doctor, date, status: "accepted" })` | `{ doctor: 1, date: 1, status: 1 }` |
| My appointments | `Appointment.find({ user })` | `{ user: 1, date: -1 }` |
| Doctor's inbox | `Appointment.find({ doctor })` | `{ doctor: 1, status: 1, date: 1 }` |
| Stories of a doctor | `Stories.find({ doctor }).sort({ submittedAt: -1 })` | `{ doctor: 1, submittedAt: -1 }` |
| Search | `$or` of case-insensitive `$regex` on 5 fields + `skip/limit` | A regex with no `^` anchor cannot use a B-tree index: it is a collection scan. Use a `text` index or Atlas Search. |

Only `email` has an index today (from `unique: true`). At a few thousand rows that is invisible; at a million appointments the slot query becomes a scan.

## Integrity: what the database guarantees vs what code hopes

| Rule | Enforced by | Safe under concurrency? |
|---|---|---|
| One account per email | Unique index | Yes |
| `status` is one of 4 values | Schema `enum` | Yes (on `save`; not on `updateOne` without `runValidators`) |
| One accepted booking per slot | Code: read then insert | **No** — add a partial unique index `{doctor, date, startTime}` where `status: "accepted"` |
| One story per patient per doctor | Code: `findOne` then insert | **No** — add a unique index `{ user: 1, doctor: 1 }` |
| Story only after a past accepted visit | Code (with a frozen clock) | Logic bug, see [Challenges](../../05-challenges.md) |

## Transactions

Booking performs `appointment.save()`, then `User.findByIdAndUpdate($push)`, then `Doctor.findByIdAndUpdate($push)`. If the process dies after the first write, the appointment exists but neither array lists it. Two fixes:

1. Wrap the three writes in a **multi-document transaction** (`session.withTransaction`), supported on Atlas replica sets.
2. Better: **drop the duplicate arrays** and always query `Appointments` by `user` or `doctor`. One write, nothing to keep in sync.

## Normalisation notes

- `Doctors.subspecialization` is declared as `[{ type: [String] }]`, an array of arrays; almost certainly meant to be `[String]`.
- `Users.age` is stored **and** derived from `DOB` in `getUserProfile`. Stored age goes stale on every birthday; derive it only.
- `Users.documents[].access[].accessExpiry` has `default: 10`, which casts to 1970-01-01. The comment says "null means no expiry"; the default should be `null`.
