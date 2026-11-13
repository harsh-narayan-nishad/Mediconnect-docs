# Health data privacy

**सवाल:** Mediconnect भारत के लोगों के medical reports, जन्मतिथियाँ और appointment history store करता है। क़ानून और telemedicine नियम क्या अपेक्षा रखते हैं, और product में क्या बदलना ज़रूरी है?

> यह public documents की engineering समझ है, legal advice नहीं। Launch से पहले consent text और data processing setup किसी वकील से review कराएँ।

## क्या लागू होता है

| स्रोत | यह क्या माँगता है (engineering शब्दों में) |
|---|---|
| **Digital Personal Data Protection Act, 2023** (DPDP) | Personal data सिर्फ़ बताए उद्देश्य के लिए, व्यक्ति के consent से process करें; उन्हें consent वापस लेने, अपना data देखने, सुधारने और मिटाने दें; उचित security safeguards रखें; breaches report करें; उद्देश्य पूरा होने पर data मिटाएँ। |
| **Telemedicine Practice Guidelines, 2020** | सिर्फ़ registered medical practitioners; doctor और patient दोनों की पहचान; consultation के लिए patient का consent; doctor consultation का record (notes, reports, prescriptions) रखे। |
| **ABDM (Ayushman Bharat Digital Mission)** | अभी optional: ABHA id से जुड़े health records, consent artefacts से share। Records के लिए भविष्य का integration रास्ता। |

## Gap analysis

| Requirement | Mediconnect आज | Gap |
|---|---|---|
| Sign-up पर उद्देश्य + consent | Patient sign-up में consent screen नहीं; doctors `concent` tick करते हैं | Patients के लिए साफ़, उद्देश्य-विशेष consent जोड़ें; version और समय store करें |
| हर sharing पर consent | Model में हर document पर हर doctor का grant है | कोई UI उसे नहीं बुलाता; expiry लागू नहीं |
| Consent वापस लेना / access revoke | कोई revoke route नहीं | `DELETE /records/:id/access/:doctorId` |
| Access और मिटाने का अधिकार | Export या account delete नहीं | Export (JSON + files) और Cloudinary पर file deletion के साथ delete-account flow |
| Security safeguards | bcrypt, CORS allow-list | Public file URLs, leaked hashes, client-side secrets (देखें [Security audit](01-security-audit.md)) |
| Breach detection | Access के logs नहीं | Access log; असामान्य reads पर alerting |
| Doctor verification | Self-registration | Listing से पहले registration number और manual जाँच |
| Consultation record | Appointment में सिर्फ़ status और reason | Appointment से जुड़े notes, consent, call start/end और prescription |
| Data minimisation | Sign-up पर `govid` array, पूरी `medicalHistory` strings store | सिर्फ़ उद्देश्य की ज़रूरत भर माँगें; ID upload optional और encrypted |

## Design बदलाव

1. **Consent ledger:** `Consents { user, purpose, version, givenAt, withdrawnAt }`; data इस्तेमाल करने वाला हर feature संबंधित consent जाँचे।
2. **Records service:** private storage, signed URLs, expiry के साथ हर-doctor grants, revoke, और append-only `AccessLog`।
3. **Account lifecycle:** मेरा data export करें; मेरा account delete करें (files hard delete, doctor के legal record के लिए रखे appointments anonymise, tombstone log करें)।
4. **Doctor onboarding:** registration number, council, document upload, admin approval, profile पर दिखने वाला `verified` flag।
5. **Minimise:** `age` हटाएँ (DOB से निकालें), government ID optional और at rest encrypted।

## फ़ैसला

असली patients के लिए privacy का काम **launch-blocking** है। पहले records service (signed URLs, expiry, revoke, access log) और consent ledger ship करें; फिर account export/delete flow; ABDM integration बाद में, requirement नहीं, feature के रूप में।
