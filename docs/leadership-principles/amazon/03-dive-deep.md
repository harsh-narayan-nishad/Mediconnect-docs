# Dive Deep

> Leaders operate at all levels, stay connected to the details, audit frequently, and are skeptical when metrics and anecdote differ.

## What the interviewer listens for
- You did not stop at the first explanation.
- You can reproduce, isolate and prove the root cause.

## Mediconnect story — "submitting a story always fails"

- **Situation:** Submitting a patient story from the doctor profile shows "Something went wrong" every time.
- **Task:** Find out why and fix it properly.
- **Action:**
  1. Reproduced in the browser: the toast came from the `catch` block, so the request never reached the server.
  2. Found `visitedFor: RequestingFor` in `handleSubmitStory` — an undefined variable, a `ReferenceError` swallowed by the `catch`.
  3. Did not stop there: read the server side. `storyController.js` computes `now` when the module loads, so after a deploy "has the visit already happened?" is judged against a frozen clock, and recent visits would be rejected even after the client fix.
  4. Also found the one-story rule was check-then-insert.
- **Result:** Three defects, one symptom. Fixes: send `visitedFor`, compute time inside the handler, add a unique index `{ user, doctor }`. The broader lesson went into the [Insights](../../syllabus/08-insights.md): catch blocks that hide errors make bugs look like network problems.

## Follow-ups
- *How did you know it wasn't the network?* — No request in the Network tab.
- *What would you add to catch this earlier?* — ESLint `no-undef`, and an end-to-end test of the story flow.
