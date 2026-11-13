# Data flows

The six flows that make Mediconnect work, each as a sequence with the exact routes and the data that moves.

## 1. Sign in

```mermaid
sequenceDiagram
  actor U as Patient
  participant App as Patient app
  participant API
  participant DB as MongoDB
  U->>App: email + password
  App->>API: POST /api/auth/login {email, password, role}
  API->>DB: Users.findOne({email})
  API->>API: bcrypt.compare → sign access + refresh JWT
  API->>DB: save refreshToken on user
  API-->>App: {token, user} + Set-Cookie refreshToken
  App->>App: localStorage token, user → navigate("/")
```

## 2. Search and open a doctor

```mermaid
sequenceDiagram
  participant App as Patient app
  participant API
  participant DB as MongoDB
  App->>API: GET /api/doctors/doctors?page=1&limit=15&search=…&city=…
  API->>DB: Doctors.find($or regex…).skip().limit() + countDocuments
  API-->>App: {doctors, totalPages}
  Note over App: last card visible → page+1 → append
  App->>API: GET /api/doctors/doctors/:id
  App->>API: GET /api/stories/doctor/:id
  API-->>App: doctor (+stories), stories with timeAgo
```

## 3. Book a slot

```mermaid
sequenceDiagram
  participant App as Patient app
  participant API
  participant DB as MongoDB
  App->>API: GET /api/appointments/slots?doctorId&date (Bearer optional)
  API->>DB: Doctor.availability for weekday, accepted appts that date
  API-->>App: [{startTime, interval, status}]
  App->>API: POST /api/appointments/request {doctorId, date, startTime, visitingFor}
  API->>DB: checks (past date, availability, accepted clash, duplicate pending)
  API->>DB: insert Appointment(pending), $push to Users & Doctors
  API-->>App: 201 appointment
  Note over API,DB: Later: doctor PATCH /api/appointments/respond → accepted / denied
```

## 4. Upload and share a record

```mermaid
sequenceDiagram
  participant App as Patient app
  participant API
  participant CL as Cloudinary
  participant DB as MongoDB
  App->>API: POST /api/user/dashboard/documents/upload (multipart file)
  API->>API: multer memoryStorage → Buffer
  API->>CL: upload_stream(folder medical-documents)
  CL-->>API: secure_url
  API->>DB: user.documents.push({file, author: user, access: []})
  API-->>App: 201
  Note over App,DB: Grant (API only today): PUT /documents/grant-access {documentId, doctorId, accessExpiry}
```

## 5. QR profile

```mermaid
sequenceDiagram
  actor Doc as Doctor (scanning)
  participant App as Patient app (#/User-page/:id)
  participant API
  Doc->>App: scan QR → open URL
  App->>API: GET /api/users/users/:id (public)
  API-->>App: name, DOB, age, gender, photo
  App->>API: GET /api/user/dashboard/documents/:id (scanner's Bearer)
  API-->>App: documents where scanner is author or in access
```

## 6. Video consultation

```mermaid
sequenceDiagram
  participant P as Patient browser
  participant Z as ZEGOCLOUD
  participant D as Doctor browser
  P->>P: generateKitTokenForTest(appID, serverSecret, roomID)
  P->>Z: joinRoom
  P-->>D: share link ?roomID=…
  D->>Z: joinRoom (same room)
  P-->>D: WebRTC media
```

## Where data lives after each flow

| Flow | Browser | API memory | MongoDB | Cloudinary |
|---|---|---|---|---|
| Sign in | `token`, `user` in localStorage; cookie | — | `refreshToken` on user | — |
| Search | doctor list in state | — | read only | photos (if any) |
| Book | toast only (slot list not refreshed) | — | Appointment + 2 array pushes | — |
| Upload | — | file Buffer (until upload ends) | document entry | file |
| QR | QR canvas (PNG on download) | — | read only | — |
| Video | — | — | nothing | — |
