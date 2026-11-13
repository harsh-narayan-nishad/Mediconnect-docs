# आर्किटेक्चर

Mediconnect कैसे जुड़ा है: तीन codebases, एक API, एक database, और उनके आस-पास की services। ऐसे लिखा गया जैसे system-design या architecture interview में समझाएँगे: क्या मौजूद है, क्यों, और उसकी कीमत क्या है।

## Documents

- [Folder और component map](01-folder-and-component-map.md) — तीनों repos का हर folder और उसमें क्या है
- [Data flows](02-data-flows.md) — sign-in, search, booking, upload, QR और video, क़दम दर क़दम
- [Design patterns और trade-offs](03-design-patterns-and-trade-offs.md) — इस्तेमाल हो रहे patterns और जो विकल्प नहीं चुने गए
- [Data model और database](04-data-model-and-database.md) — collections, indexes, consistency
- [लाखों तक scaling](05-scaling-to-millions.md) — पहले क्या टूटता है और एक instance से कई तक का रास्ता

## System एक तस्वीर में

```mermaid
flowchart TB
  subgraph Browser
    PA[Patient app\nReact 18 + Vite\nHashRouter]
    DA[Doctor app\nReact 18 + TS + Vite\nBrowserRouter]
  end
  PA -- JSON / Bearer --> API
  DA -- JSON / Bearer --> API
  subgraph Render
    API[Express 4 API\nroutes → middleware → controllers → Mongoose]
  end
  API --> DB[(MongoDB Atlas\nUsers · Doctors · Appointments · Stories)]
  API --> CL[(Cloudinary\nmedical files)]
  PA -. WebRTC .- ZG[ZEGOCLOUD]
  PA -. file links .-> CL
```

## Design किन principles पर चलता है (और कहाँ अभी नहीं)

| Principle | कौन पालन करता है | अभी नहीं |
|---|---|---|
| नियमों का एक source of truth | सारे नियम API में हैं | कुछ नियम सिर्फ़ UI में हैं (जैसे "Search box cannot be empty") — UX के लिए ठीक, पर API को भी जाँचना चाहिए |
| Stateless servers | Sessions JWTs हैं, server memory नहीं | Story का "now" module state है |
| Least privilege | Appointment responses पर ownership checks | Public routes पूरे documents लौटाते हैं; कोई भी doctor किसी भी patient की file में upload कर सकता है |
| Database invariants की गारंटी देता है | Unique email | Slot और story की uniqueness code checks हैं |
| ज़ोर से fail होना | Messages के साथ `400`/`403`/`404` | कई components में errors `console.error` में दबा दी जाती हैं |
