# Video consultation

How the patient app starts a video call, what ZEGOCLOUD does, and what must change before real consultations.

## How it works today

- Route `#/video` renders `VideoConfrence.jsx` full screen. It is reached from the pricing section and from the doctor profile.
- The room id comes from `?roomID=` in the URL, or a random 5-character id.
- The component builds a **test kit token** in the browser with `ZegoUIKitPrebuilt.generateKitTokenForTest(appID, serverSecret, roomID, userID, userName)`, using a random user id and name.
- `zp.joinRoom({ container, scenario: { mode: VideoConference }, sharedLinks: [...] })` mounts the full UI (camera, mic, screen share, chat, participant list) and shows a "Personal link" others can open to join the same room.

```mermaid
sequenceDiagram
  participant P as Patient browser
  participant Z as ZEGOCLOUD
  participant D as Doctor browser
  P->>P: kitToken = generateKitTokenForTest(appID, serverSecret, room)
  P->>Z: joinRoom(kitToken) (WebSocket signalling)
  D->>Z: opens shared link, same room
  P-->>D: audio / video (WebRTC, UDP, TURN relay if needed)
```

## Why ZEGOCLOUD

WebRTC alone gives media transport. A usable consultation also needs signalling, STUN/TURN servers, reconnection, device selection, layout and recording hooks. A pre-built UIKit gives all of that in ~40 lines; the cost is per-minute pricing and less control over the UI.

## Problems

| Problem | Why it matters |
|---|---|
| `serverSecret` is hard-coded in the client bundle | Anyone can mint tokens for this ZEGOCLOUD project and run calls billed to it. **Rotate the secret.** |
| `generateKitTokenForTest` is meant for development | Production should use tokens generated on a server |
| Rooms are not tied to appointments | Anyone with the link joins; no check that it is the right doctor and patient or the right time |
| Random user names | The doctor cannot tell who joined |

## Target design

1. Add `POST /api/appointments/:id/video-token` (login required). The API checks the caller is that appointment's patient or doctor, that it is `accepted`, and that now is within, say, 10 minutes of the slot.
2. The API generates a **production token** (ZEGOCLOUD Token04) with `roomID = appointmentId`, `userID = caller id`, a 1-hour expiry; the secret stays in an environment variable.
3. The client calls `ZegoUIKitPrebuilt.generateKitTokenForProduction(appID, token, roomID, userID, userName)` and joins with the real name.
4. Remove `sharedLinks`; joining is only through the appointment page.
5. Record consent and call start/end times on the appointment (telemedicine guidelines expect a record of the consultation).
