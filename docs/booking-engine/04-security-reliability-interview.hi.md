# Security, reliability और interview playbook

Booking engine का दुरुपयोग कैसे हो सकता है, यह कैसे fail होता है, और interview में इसके बारे में कैसे बात करें।

## Threat model

| Threat | कैसे | आज | Mitigation |
|---|---|---|---|
| Slot hoarding | एक script लोकप्रिय doctor का हर slot request करती है | हर patient की असीमित pending requests | हर patient की हर doctor पर अधिकतम N live requests; `POST /request` पर rate limit |
| नकली doctor action | Patient `PATCH /respond` बुलाता है | रुका हुआ: ownership check `appointment.doctor === req.user.id` | बनाए रखें; स्पष्टता के लिए `requireRole("doctor")` जोड़ें |
| किसी और के लिए booking | Body में `userId` बदलना | संभव नहीं: user id token से आता है | बनाए रखें |
| Schedules की गिनती | `GET /slots` public है | दिखाता है कौन-से slots लिए गए (किसने नहीं) | स्वीकार्य; scraping रोकने को rate-limit |
| Replay / double submit | Network retry या double click | Duplicate pending सिर्फ़ तब जब fields ठीक मेल खाएँ | Idempotency key + unique partial index |
| Denial of service | Doctor द्वारा save किया `slotInterval: 0` | `generateTimeSlots` में **infinite loop** पूरी API जमा देता है | Save पर validate; loop में guard |
| Populate से data leak | `GET /appointments/doctor` `user` को `fullname email` के साथ populate करता है | Doctor को email दिखता है | Care के लिए स्वीकार्य; इससे ज़्यादा कभी न लौटाएँ |

## Failure modes

| Failure | असर | Handling |
|---|---|---|
| Booking के दौरान Mongo उपलब्ध नहीं | Patient को 500 | Client retry दिखाए; idempotency key retry को सुरक्षित बनाती है |
| Insert और `$push` के बीच crash | Appointment arrays से ग़ायब | Arrays हटाएँ, या transaction |
| Doctor कभी जवाब नहीं देता | Request हमेशा pending | N घंटे बाद या slot शुरू होने पर pending requests auto-expire; patient को बताएँ |
| Instances के बीच clock skew | "पिछली तारीख़" अलग-अलग आँकी जाती है | DB time (`$$NOW`) या NTP इस्तेमाल करें; कुछ सेकंड सहें |
| Render पर cold start | पहली slot fetch में सेकंड लगते हैं | Loading state; always-on instance |
| Booking के बाद availability बदली | Accepted appointment अब hours से बाहर | Accepted appointments रखें; doctor को चेतावनी; चुपचाप कभी delete न करें |

## Observability

हर transition पर एक structured line log करें: `{ event: "appointment.accepted", appointmentId, doctorId, date, startTime, latencyMs }`। Track करें: requests प्रति मिनट, accept/deny अनुपात, जवाब देने का समय, `409 SLOT_TAKEN` गिनती (दुर्लभ होनी चाहिए; उछाल का मतलब UI bug या दुरुपयोग)।

## Interview playbook

### 60-second pitch
"Mediconnect patients को doctors book करने देता है। Doctors weekly hours तय करते हैं; engine उन्हें किसी तारीख़ के slots में फैलाता है, patients request करते हैं, doctors approve करते हैं। दिलचस्प हिस्सा correctness है: पहला version availability check करके फिर insert करता था, जिसमें race है। Fix invariant को MongoDB में डालता है, accepted `(doctor, date, startTime)` पर partial unique index से, और हर state बदलाव को atomic conditional update बनाता है, ताकि timing कुछ भी हो double booking असंभव हो, और retries idempotent हों।"

### संभावित सवाल और मज़बूत जवाब

| सवाल | एक साँस में जवाब |
|---|---|
| Insert से पहले बस check क्यों नहीं? | Check और write के बीच दूसरी request चल सकती है; सिर्फ़ atomic operation या constraint वह खिड़की बंद करता है। |
| Partial index क्यों? | एक slot पर कई pending requests allowed हैं; सिर्फ़ accepted unique होने चाहिए। |
| Optimistic या pessimistic concurrency? | Optimistic: कोई lock नहीं; conflicts write पर (`E11000`) पकड़े जाते हैं और `409` के रूप में बताए जाते हैं। |
| SQL होता तो? | Postgres में `UNIQUE (doctor_id, date, start_time) WHERE status = 'accepted'`, या transaction के अंदर slot row पर `SELECT … FOR UPDATE`। |
| Patient के type करते समय slot ग़ायब होने से कैसे रोकें? | Redis में 5-मिनट TTL वाला soft hold, दूसरों को "held" दिखे; correctness फिर भी index से। |
| Test कैसे करते हो? | असली Mongo replica set पर 50 parallel accepts चलाकर assert करें कि ठीक एक सफल हो; CI में चलाएँ। |
| National platform तक कैसे scale होगा? | Appointments को doctor से shard करें; हर (doctor, date) की slot lists Redis में cache करें और बदलाव पर invalidate करें; unique index हर shard पर चलता है क्योंकि shard key का prefix `doctor` है। |
| Time zones? | `startsAt` UTC instants के रूप में store करें, doctor का zone रखें, उसी zone में slots बनाएँ, देखने वाले के zone में दिखाएँ। |

### STAR story: double-booking fix
- **Situation:** [Demo से पहले / code review के दौरान] booking flow की review।
- **Task:** पक्का करना कि कोई slot कभी दो बार confirm न हो।
- **Action:** Race को trace किया (`await`s के पार check-then-insert); दिखाया कि accept में slot check है ही नहीं; partial unique index, atomic transitions, sibling requests का auto-deny और parallel race test design किया।
- **Result (target):** Race test 50/50 बार pass होता है और bugs की पूरी श्रेणी असंभव हो जाती है, सिर्फ़ कम संभावित नहीं। [Implement करने के बाद अपनी असली संख्याएँ बताएँ।]
