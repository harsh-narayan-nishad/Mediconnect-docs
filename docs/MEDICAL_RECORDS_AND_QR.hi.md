# Medical records और QR sharing

Patients reports और prescriptions कैसे store करते हैं, doctors patient की file में कैसे जोड़ते हैं, कौन क्या देख सकता है, और QR code profile कैसे share करता है।

## Data model

हर patient (`Users`) में एक embedded array है:

```js title="models/Users.js (documents field)" principle="Access list lives next to the file"
documents: [{
  file: String,                                   // Cloudinary secure_url
  access: [{ doctor: ObjectId /* Doctors */, accessExpiry: Date /* default: 10 → 1970! */ }],
  author: ObjectId /* who uploaded: the patient's own id, or a doctor's id */,
}]
```

## Patient record upload करता है

1. Dashboard → **Documents** tab → `PdfUpload.jsx` `file` (और एक `message` जिसे API नज़रअंदाज़ करती है) के साथ `FormData` बनाता है।
2. `POST /api/user/dashboard/documents/upload` → `multer.memoryStorage()` file को RAM में रखता है।
3. `cloudinary.uploader.upload_stream({ folder: "medical-documents", resource_type: "auto" })` उसे store करता है।
4. `{ file: secure_url, access: [], author: <patient id> }` `user.documents` में push होता है।

## Doctor patient की file में upload करता है

`POST /api/doctor/dashboard/upload-document/:userId` `multer-storage-cloudinary` (folder `medical_documents`, jpg/jpeg/png/pdf) इस्तेमाल करता है और `{ file, author: <doctor id>, access: [{ doctor: <doctor id>, accessExpiry: null }] }` push करता है। आज **कोई भी** logged-in doctor **किसी भी** patient की file में upload कर सकता है; इसके लिए दोनों के बीच accepted appointment ज़रूरी होना चाहिए।

## Records की सूची

| कौन | Route | क्या मिलता है |
|---|---|---|
| Patient खुद | `GET /api/user/dashboard/documents` | अपने सारे documents, नए पहले, हर एक के author के नाम के साथ (पहले Users में, फिर Doctors में खोजा) |
| Doctor (या कोई भी logged in) | `GET /api/user/dashboard/documents/:userId` | उस patient के वे documents जहाँ caller `author` है या `access` में है |
| Doctor | `GET /api/doctor/dashboard/shared-documents` | इरादा: जिन patients ने मेरे साथ share किया। टूटा हुआ: नीचे देखें |

Patient की list हर file को link (`href={doc.file}`) के रूप में render करती है, type URL के अंत से अंदाज़ा लगाकर (PDF, Word, image)।

## Access देना

`{ documentId, doctorId, accessExpiry? }` के साथ `PUT /api/user/dashboard/documents/grant-access` `access` में doctor की entry जोड़ता या update करता है। **अभी कोई screen इसे नहीं बुलाती**, इसलिए असल में `/documents/:userId` से सिर्फ़ authors ही documents देखते हैं।

## QR code

`QrCodeGenerator.jsx` `localStorage` से user पढ़ता है और 260 px का `QRCodeCanvas` (बीच में logo के साथ) render करता है, जो encode करता है:

```text
https://medconnect-user.netlify.app/#/User-page/<userId>
```

Patient इसे PNG के रूप में download कर सकता है। Scan करने पर `UserProfile.jsx` खुलता है, जो:

1. `GET /api/users/users/:id` (**public**) बुलाता है → नाम, DOB, age, gender, photo।
2. *Scan करने वाले* के token से `GET /api/user/dashboard/documents/:id` बुलाता है → वे documents जो scanner देख सकता है (logged in न हो या grant न मिला हो तो कोई नहीं)।

## Privacy आकलन

| Finding | गंभीरता | Fix |
|---|---|---|
| Cloudinary URLs public और स्थायी हैं; link वाला कोई भी हमेशा के लिए file खोल सकता है | High | `type: "authenticated"` से upload; API `access` जाँचने के बाद ही मिनटों में expire होने वाले signed URLs लौटाए |
| `accessExpiry` कभी जाँचा नहीं जाता; default 1970 बन जाता है | High | हर read पर `accessExpiry == null || accessExpiry > now` filter; default `null` |
| QR raw user id encode करता है; profile endpoint public है | Medium | QR में signed, short-lived share token; profile के लिए logged-in doctor ज़रूरी |
| कोई भी doctor किसी भी patient की file में upload कर सकता है | Medium | दोनों के बीच accepted appointment ज़रूरी करें |
| `sharedDocuments` Users को refer करने वाले field में document ids रखता है; embedded path पर nested populate | Medium (feature टूटा) | Patient ids रखें; `Users.find({ "documents.access.doctor": doctorId })` query करें |
| Patient route पर upload size या type limit नहीं | Medium | `limits: { fileSize: 10 MB }`, MIME types की allow-list, malware scan |
| कोई audit log नहीं | Medium | Append-only `AccessLog { who, patient, document, at, action }` |

Health records **संवेदनशील personal data** हैं; भारत के DPDP Act 2023 के तहत platform को किसी उद्देश्य के लिए consent लेना, patient को उसे वापस लेने देना, और breach से बचाना होता है। Expire होने वाले grants और audit log इसके लिए न्यूनतम technical controls हैं। देखें [Health data privacy](research/03-health-data-privacy.md)।
