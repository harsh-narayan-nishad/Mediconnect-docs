# 04 · MongoDB and Mongoose

Database questions answered with the Mediconnect data model: `Users`, `Doctors`, `Appointments`, `Stories`.

## Modelling

| Question | Answer | In Mediconnect |
|---|---|---|
| Embed or reference? | Embed what is read together and bounded; reference what grows or is queried on its own. | Availability embedded in Doctors; Appointments referenced. |
| Downsides of large embedded arrays? | 16 MB document cap, whole-array rewrites, no efficient index for cross-document queries. | `Users.documents` with access lists. |
| What is `populate`? | A Mongoose feature that runs a second query to replace ids with documents. | `Appointment.find({ user }).populate('doctor', 'fullname specialization')`. |
| `lean()`? | Returns plain objects instead of Mongoose documents: faster, less memory, no methods. | Search results should be `lean()`. |
| Schema validation? | Types, `required`, `enum`, `min/max`, `unique` (an index, not a validator). | `status` enum; `ratings` 0–5; `unique` email. |

## Indexes

- **B-tree indexes** serve equality, range and sort on a prefix of the indexed fields: `{ doctor: 1, date: 1, status: 1 }` serves "accepted appointments for this doctor on this date".
- **ESR rule:** put **E**quality fields first, then **S**ort, then **R**ange.
- **Partial indexes** index only matching documents; with `unique` they enforce "one accepted booking per slot" while allowing many pending.
- **Text / Atlas Search** for free-text doctor search; an unanchored `$regex` cannot use a normal index.
- Check with `explain("executionStats")`: `IXSCAN` good, `COLLSCAN` on a big collection bad.

## Consistency

| Question | Answer |
|---|---|
| Are single-document writes atomic? | Yes, including updates to embedded arrays. |
| Multi-document? | Use a transaction (`session.withTransaction`) on a replica set; or design so one write is enough. |
| What does `findOneAndUpdate` with a condition give you? | An atomic compare-and-set: `{ _id, status: "pending" }` → `accepted` succeeds for exactly one caller. |
| Write concern? | `w: "majority"` for bookings so an acknowledged write survives failover. |

## Aggregation examples

```js title="Doctor stats" principle="Aggregation instead of N queries"
Appointment.aggregate([
  { $match: { doctor: doctorId, date: { $gte: monthStart, $lt: monthEnd } } },
  { $group: { _id: "$status", count: { $sum: 1 } } }
]);
```

```js title="Recommendation share from stories"
Stories.aggregate([
  { $match: { doctor: doctorId } },
  { $group: { _id: null, total: { $sum: 1 }, yes: { $sum: { $cond: ["$recommended", 1, 0] } } } },
  { $project: { _id: 0, total: 1, recommendedPct: { $multiply: [{ $divide: ["$yes", "$total"] }, 100] } } }
]);
```

These would replace the doctor dashboard's sample charts with real data.

## Questions to expect

1. *How do you prevent double booking in MongoDB?* — Partial unique index + conditional atomic update; see [Concurrency and double-booking](../booking-engine/03-concurrency-and-double-booking.md).
2. *How would you paginate the doctor list at scale?* — Cursor on `_id` (or a sort key): `find({ _id: { $gt: lastId } }).limit(15)`, not `skip`.
3. *How would you store "documents shared with doctor X" for fast lookup?* — A separate `RecordAccess` collection indexed by `{ doctor, expiresAt }`.
4. *Sharding key for appointments?* — `{ doctor: "hashed" }` (or `{ doctor: 1, date: 1 }`): queries are per doctor, and the unique index includes the shard key prefix.
