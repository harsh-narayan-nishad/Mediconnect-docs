# Case study: telemedicine platform design करें

बड़े पैमाने पर सुरक्षित video consultations कैसे design करें: सही समय पर सही call में जुड़ना, media routing, recordings, prescriptions और compliance। Mediconnect का `#/video` room इसका न्यूनतम रूप है।

## 1. Requirements

**Functional:** patient और doctor एक scheduled consultation में जुड़ते हैं; waiting room; audio/video/screen share; call के दौरान chat और file share; consent के साथ optional recording; call के बाद e-prescription; network गिरने के बाद reconnect।

**Non-functional:** glass-to-glass latency < 400 ms; 3G-जैसे networks पर चले (adaptive bitrate); transit में end-to-end encryption; सिर्फ़ दोनों पक्ष (और बुलाया गया staff) जुड़ सकें; हर consultation का audit trail।

## 2. Scale

| Item | अनुमान |
|---|---|
| Consultations | 200 k/दिन, औसत 12 min |
| Peak concurrent calls | ~8 k |
| हर call का media | 2 × ~1 Mbps up/down |
| SFUs से peak media bandwidth | ~16 Gbps (अगर relayed) |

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

- **Peer-to-peer बनाम SFU:** दो पक्षों के लिए P2P सबसे सस्ता है, पर SFU (selective forwarding unit) server-side recording, translator या nurse जोड़ना, और खराब networks पर बेहतर व्यवहार (simulcast) देता है। SFU चुनें; खर्च माँगे तभी P2P पर लौटें।
- **TURN:** ~15–20 % users ऐसे networks के पीछे हैं जो UDP रोकते हैं; port 443 पर TLS वाला TURN उन्हें चलाता है।

## 4. सही call में जुड़ना

1. Appointment `accepted` और paid है।
2. Client `POST /consultations/{appointmentId}/token` माँगता है। API जाँचती है कि caller patient या doctor है और now ∈ [start − 10 min, end + 30 min]।
3. Token service `{ room: appointmentId, user, role, exp: 1h }` को server secret से sign करती है।
4. Patient **waiting room** में आता है; doctor उसे अंदर लेता है।

==Secret कभी browser तक नहीं पहुँचता।== Mediconnect का test-token integration आज ठीक यही गलत करता है (देखें [Video consultation](../VIDEO_CONSULTATION.md))।

## 5. खराब networks पर quality

- **Simulcast:** भेजने वाला 3 qualities encode करता है; SFU हर receiver को उतना देता है जितना वह ले सके।
- Congestion control (GCC) से **adaptive bitrate**; video से ऊपर audio की प्राथमिकता; सीमा से नीचे audio-only।
- **Reconnect:** network बदलने पर ICE restart; room 2 मिनट तक जीवित रखें।

## 6. Records और compliance

| Requirement | Design |
|---|---|
| Consultation (और recording) से पहले consent | Consultation पर timestamp के साथ stored |
| Patient और doctor की पहचान | Verified accounts; doctor का registration number दिखाया जाता है |
| Consultation का record | Start/end time, participants, notes, prescription id append-only audit table में |
| Data protection (DPDP Act 2023) | उद्देश्य-बद्ध consent, request पर deletion, breach notification process |
| Recording storage | Per-tenant keys से at rest encrypted; retention policy; access logged |

## 7. Failure modes

| Failure | Mitigation |
|---|---|
| SFU node मर जाए | Clients region के दूसरे node से reconnect; room state shared store में |
| Region outage | ज़्यादा latency वाला fallback region; आख़िरी उपाय phone dial-in |
| Token service down | पिछले मिनटों में जारी tokens का छोटा cache; open की जगह closed fail (join नहीं) |
| Doctor देर से | ETA के साथ waiting room; 15 min बाद auto-reschedule का प्रस्ताव |

## 8. Build या buy

| विकल्प | कब |
|---|---|
| CPaaS UIKit (ZEGOCLOUD, Twilio, Agora) | शुरुआती stage: launch में दिन, per minute भुगतान |
| Open-source SFU (LiveKit, mediasoup, Janus) | जब minutes इतने हों कि infrastructure सस्ता पड़े, या data residency self-hosting माँगे |

Mediconnect का आज buy करना सही है; तुरंत fix है appointments से बँधे server-minted tokens।
