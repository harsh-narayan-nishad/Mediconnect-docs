# Medical records & QR sharing

How patients store reports and prescriptions, how doctors add to a patient's file, who may see what, and how the QR code shares a profile.

## Data model

Each patient (`Users`) holds an embedded array:

```js title="models/Users.js (documents field)" principle="Access list lives next to the file"
documents: [{
  file: String,                                   // Cloudinary secure_url
  access: [{ doctor: ObjectId /* Doctors */, accessExpiry: Date /* default: 10 → 1970! */ }],
  author: ObjectId /* who uploaded: the patient's own id, or a doctor's id */,
}]
```

## Patient uploads a record

1. Dashboard → **Documents** tab → `PdfUpload.jsx` builds `FormData` with `file` (and a `message` the API ignores).
2. `POST /api/user/dashboard/documents/upload` → `multer.memoryStorage()` holds the file in RAM.
3. `cloudinary.uploader.upload_stream({ folder: "medical-documents", resource_type: "auto" })` stores it.
4. `{ file: secure_url, access: [], author: <patient id> }` is pushed to `user.documents`.

## Doctor uploads into a patient's file

`POST /api/doctor/dashboard/upload-document/:userId` uses `multer-storage-cloudinary` (folder `medical_documents`, jpg/jpeg/png/pdf) and pushes `{ file, author: <doctor id>, access: [{ doctor: <doctor id>, accessExpiry: null }] }`. **Any** logged-in doctor can upload into **any** patient's file today; it should require an accepted appointment between them.

## Listing records

| Who | Route | What they get |
|---|---|---|
| The patient | `GET /api/user/dashboard/documents` | All own documents, newest first, each with the author's name (looked up in Users, then Doctors) |
| A doctor (or anyone logged in) | `GET /api/user/dashboard/documents/:userId` | Documents of that patient where caller is the `author` or appears in `access` |
| A doctor | `GET /api/doctor/dashboard/shared-documents` | Intended: patients who shared with me. Broken: see below |

The patient's list renders each file as a link (`href={doc.file}`), guessing the type from the URL ending (PDF, Word, image).

## Granting access

`PUT /api/user/dashboard/documents/grant-access` with `{ documentId, doctorId, accessExpiry? }` adds or updates the doctor's entry in `access`. **No screen calls it yet**, so in practice only authors see documents through `/documents/:userId`.

## The QR code

`QrCodeGenerator.jsx` reads the user from `localStorage` and renders a 260 px `QRCodeCanvas` (with the logo in the middle) that encodes:

```text
https://medconnect-user.netlify.app/#/User-page/<userId>
```

The patient can download it as a PNG. Scanning it opens `UserProfile.jsx`, which:

1. Calls `GET /api/users/users/:id` (**public**) → name, DOB, age, gender, photo.
2. Calls `GET /api/user/dashboard/documents/:id` with the *scanner's* token → the documents that scanner may see (none if not logged in or not granted).

## Privacy assessment

| Finding | Severity | Fix |
|---|---|---|
| Cloudinary URLs are public and permanent; anyone with the link can open the file forever | High | Upload as `type: "authenticated"`; API returns signed URLs that expire in minutes, only after checking `access` |
| `accessExpiry` is never checked; default casts to 1970 | High | Filter `accessExpiry == null || accessExpiry > now` on every read; default `null` |
| QR encodes the raw user id; profile endpoint is public | Medium | QR carries a signed, short-lived share token; profile requires a logged-in doctor |
| Any doctor can upload into any patient's file | Medium | Require an accepted appointment between them |
| `sharedDocuments` stores document ids in a field that references Users; nested populate on an embedded path | Medium (feature broken) | Store patient ids; query `Users.find({ "documents.access.doctor": doctorId })` |
| No upload size or type limit on the patient route | Medium | `limits: { fileSize: 10 MB }`, allow-list MIME types, scan for malware |
| No audit log | Medium | Append-only `AccessLog { who, patient, document, at, action }` |

Health records are **sensitive personal data**; under India's DPDP Act 2023 the platform must collect consent for a purpose, let the patient withdraw it, and protect against breach. Expiring grants plus an audit log are the minimum technical controls for that. See [Health data privacy](research/03-health-data-privacy.md).
