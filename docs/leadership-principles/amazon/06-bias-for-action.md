# Bias for Action

> Speed matters in business. Many decisions and actions are reversible and do not need extensive study. We value calculated risk taking.

## What the interviewer listens for
- You told reversible from irreversible decisions.
- You moved quickly on the reversible one and contained the risk.

## Mediconnect story — video consultations in a day

- **Situation:** Video consultation was the feature that made Mediconnect more than a booking form, but building WebRTC (signalling, STUN/TURN, UI) would take weeks.
- **Task:** Get a working consultation room in front of users fast.
- **Action:** Treated the vendor choice as reversible: integrated ZEGOCLOUD's prebuilt UIKit behind one component (`VideoConfrence.jsx`) and one route (`#/video`), so it could be swapped later. Used the vendor's test token to get a demo working quickly. [Add how long it took.]
- **Result:** A working video room in about 40 lines of code. The calculated risk had a cost that was later made explicit: the test token puts the server secret in the browser and rooms are not tied to appointments. The [video doc](../../VIDEO_CONSULTATION.md) records the fix: server-minted tokens per appointment, and rotating the secret.

## Follow-ups
- *Would you do it the same way again?* — Yes for the vendor; no for shipping the test token beyond a demo. I would put the token endpoint on the server from day one; it is an hour of work.
- *What made it reversible?* — One component boundary; nothing else imports the SDK.
