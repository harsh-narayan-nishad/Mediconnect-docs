# Netflix's Leadership Principles

Netflix publishes its culture as four core principles, with eight values inside the first one. The headings below follow that published structure. The text under each is original and describes what the idea means when the product is Mediconnect.

Reference: [Netflix culture, jobs.netflix.com/culture](https://jobs.netflix.com/culture)

## The Dream Team

**In Mediconnect:** a small team where each person can own a whole flow: booking, records, video, or the doctor app.

- People are trusted with end-to-end ownership, from schema to screen.
- Reviews look at outcomes (does booking work for real patients?) not at lines written.
- Respect for patients' trust is a hiring bar as much as technical skill.

**Question to ask:** would I trust this person to ship a change to medical records on their own?

### Selflessness
Fix the shared problem (one `VITE_API_URL`, one `authFetch`) even if your own feature already works.

### Judgment
Know which risks are reversible (choosing a video vendor) and which are not (leaking health data), and act accordingly.

### Candor
Say plainly that the doctor dashboard shows sample data, and that login leaks password hashes, before someone else finds it.

### Creativity
Solve problems with the simplest correct tool: a partial unique index instead of a distributed lock.

### Courage
Delay a feature to fix correctness; tell a stakeholder "not ready for real patients yet".

### Inclusion
Design for patients who speak different languages, use old phones, or are not comfortable with apps.

### Curiosity
Ask why the story submit fails, and keep asking until you find all three causes, not just the first.

### Resilience
When the free host sleeps or a vendor fails, degrade gracefully and keep the patient informed.

## People Over Process

**In Mediconnect:** few rules, but clear context about what matters.

- A short [production checklist](../../PRODUCTION_CHECKLIST.md) instead of a heavy approval process.
- Engineers decide how to fix a problem once the invariant ("one patient per slot") is agreed.
- Context is written down (these docs) so decisions do not depend on one person.

## Uncomfortably Exciting

**In Mediconnect:** healthcare is a hard domain; aim high but stay honest about risk.

- Telemedicine, records and booking together are ambitious for a small team.
- Ship small slices to real users early, but never compromise on privacy to move faster.
- Treat incidents (a double booking, a leak) as learning, written up without blame.

## Great and Always Better

**In Mediconnect:** every iteration should leave the system safer and simpler.

- Remove commented-out old schemas; rely on git history.
- Replace code checks with database guarantees one by one.
- Measure: cold-start time, `409 SLOT_TAKEN` rate, time for a doctor to answer a request.
