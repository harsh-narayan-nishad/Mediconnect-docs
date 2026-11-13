# Video consultation

Patient app video call कैसे शुरू करता है, ZEGOCLOUD क्या करता है, और असली consultations से पहले क्या बदलना ज़रूरी है।

## आज यह कैसे काम करता है

- Route `#/video` `VideoConfrence.jsx` को full screen render करता है। यहाँ pricing section और doctor profile से पहुँचते हैं।
- Room id URL के `?roomID=` से आता है, या एक random 5-character id।
- Component browser में `ZegoUIKitPrebuilt.generateKitTokenForTest(appID, serverSecret, roomID, userID, userName)` से **test kit token** बनाता है, random user id और नाम के साथ।
- `zp.joinRoom({ container, scenario: { mode: VideoConference }, sharedLinks: [...] })` पूरा UI (camera, mic, screen share, chat, participant list) mount करता है और एक "Personal link" दिखाता है जिससे दूसरे उसी room में जुड़ सकते हैं।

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

## ZEGOCLOUD क्यों

अकेला WebRTC media transport देता है। काम का consultation signalling, STUN/TURN servers, reconnection, device चयन, layout और recording hooks भी माँगता है। Pre-built UIKit यह सब ~40 lines में देता है; कीमत है per-minute pricing और UI पर कम नियंत्रण।

## समस्याएँ

| समस्या | क्यों मायने रखती है |
|---|---|
| `serverSecret` client bundle में hard-coded है | कोई भी इस ZEGOCLOUD project के tokens बनाकर उसके खर्च पर calls चला सकता है। **Secret rotate करें।** |
| `generateKitTokenForTest` development के लिए है | Production में server पर बने tokens इस्तेमाल होने चाहिए |
| Rooms appointments से बँधे नहीं | Link वाला कोई भी जुड़ जाता है; सही doctor-patient या सही समय की कोई जाँच नहीं |
| Random user names | Doctor नहीं बता सकता कि कौन जुड़ा |

## Target design

1. `POST /api/appointments/:id/video-token` (login ज़रूरी) जोड़ें। API जाँचे कि caller उस appointment का patient या doctor है, वह `accepted` है, और अभी का समय slot के, मान लें, 10 मिनट के भीतर है।
2. API `roomID = appointmentId`, `userID = caller id`, 1-घंटे की expiry के साथ **production token** (ZEGOCLOUD Token04) बनाए; secret environment variable में रहे।
3. Client `ZegoUIKitPrebuilt.generateKitTokenForProduction(appID, token, roomID, userID, userName)` बुलाए और असली नाम से जुड़े।
4. `sharedLinks` हटाएँ; जुड़ना सिर्फ़ appointment page से हो।
5. Appointment पर consent और call के शुरू/ख़त्म होने का समय दर्ज करें (telemedicine guidelines consultation का record चाहती हैं)।
