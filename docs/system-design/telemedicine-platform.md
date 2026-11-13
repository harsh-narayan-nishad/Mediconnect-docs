# Case study: design a telemedicine platform

How to design secure video consultations at scale: joining the right call at the right time, media routing, recordings, prescriptions and compliance. Mediconnect's `#/video` room is the minimal version.

## 1. Requirements

**Functional:** a patient and a doctor join a scheduled consultation; waiting room; audio/video/screen share; chat and file share during the call; optional recording with consent; e-prescription after the call; reconnect after network drops.

**Non-functional:** glass-to-glass latency < 400 ms; works on 3G-class networks (adaptive bitrate); end-to-end encryption in transit; only the two parties (plus invited staff) can join; audit trail of every consultation.

## 2. Scale

| Item | Estimate |
|---|---|
| Consultations | 200 k/day, average 12 min |
| Peak concurrent calls | ~8 k |
| Media per call | 2 × ~1 Mbps up/down |
| Peak media bandwidth through SFUs | ~16 Gbps (if relayed) |

## 3. Architecture

```mermaid
flowchart LR
  P[Patient app] -- HTTPS --> API[Consultation API]
  D[Doctor app] -- HTTPS --> API
  API --> DB[(Appointments,\nconsultations, audit)]
  API --> T[Token service\nshort-lived room tokens]
  P & D -- WebSocket --> SIG[Signalling]
  P & D -->|WebRTC SRTP over UDP| SFU[SFU cluster\nper region]
  P & D -. TURN/TLS 443 .-> TURN[TURN relays]
  SFU --> REC["Recorder, consent only"] --> OS[(Encrypted object storage)]
  API --> RX[e-Prescription service]
```

- **Peer-to-peer vs SFU:** for two parties P2P is cheapest, but an SFU (selective forwarding unit) gives server-side recording, adding a translator or a nurse, and better behaviour on poor networks (simulcast). Choose SFU; fall back to P2P only if cost demands.
- **TURN:** ~15–20 % of users sit behind networks that block UDP; TURN over TLS on port 443 makes them work.

## 4. Joining the right call

1. Appointment is `accepted` and paid.
2. Client asks `POST /consultations/{appointmentId}/token`. The API checks the caller is the patient or doctor and that now ∈ [start − 10 min, end + 30 min].
3. Token service signs `{ room: appointmentId, user, role, exp: 1h }` with a server secret.
4. Patient lands in a **waiting room**; the doctor admits them.

==The secret never reaches the browser.== This is exactly what Mediconnect's test-token integration gets wrong today (see [Video consultation](../VIDEO_CONSULTATION.md)).

## 5. Quality on bad networks

- **Simulcast:** sender encodes 3 qualities; SFU forwards what each receiver can take.
- **Adaptive bitrate** from congestion control (GCC); audio priority over video; drop to audio-only below a threshold.
- **Reconnect:** ICE restart on network change; keep the room alive for 2 minutes.

## 6. Records and compliance

| Requirement | Design |
|---|---|
| Consent before consultation (and recording) | Stored with timestamp on the consultation |
| Identification of patient and doctor | Verified accounts; doctor registration number shown |
| Record of the consultation | Start/end time, participants, notes, prescription id in an append-only audit table |
| Data protection (DPDP Act 2023) | Purpose-bound consent, deletion on request, breach notification process |
| Recording storage | Encrypted at rest with per-tenant keys; retention policy; access logged |

## 7. Failure modes

| Failure | Mitigation |
|---|---|
| SFU node dies | Clients reconnect to another node in the region; room state in a shared store |
| Region outage | Fallback region with higher latency; phone dial-in as last resort |
| Token service down | Short cache of tokens issued in the last minutes; fail closed (no join) rather than open |
| Doctor late | Waiting room with ETA; auto-reschedule offer after 15 min |

## 8. Build or buy

| Option | When |
|---|---|
| CPaaS UIKit (ZEGOCLOUD, Twilio, Agora) | Early stage: days to launch, pay per minute |
| Open-source SFU (LiveKit, mediasoup, Janus) | When minutes are high enough that infrastructure is cheaper, or data residency demands self-hosting |

Mediconnect is right to buy today; the immediate fix is server-minted tokens tied to appointments.
