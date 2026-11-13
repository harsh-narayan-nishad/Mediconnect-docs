# Double-booking: race reproduce करना

**सवाल:** क्या सच में दो patients को एक ही slot मिल सकता है, या यह सिर्फ़ सैद्धांतिक चिंता है?

## Code से तर्क

- `requestAppointment` *accepted* appointments जाँचता है, फिर एक *pending* insert करता है। Design से एक slot पर कई pending requests allowed हैं।
- `respondToAppointment` (accept) सिर्फ़ यह जाँचता है कि यह appointment `pending` है और doctor का है। यह **नहीं** जाँचता कि उसी slot का कोई और appointment पहले से accepted है।
- इसलिए race की ज़रूरत भी नहीं: 10:30 की दो requests accept करने वाला doctor (inbox में दो clicks) double booking बना देता है। Concurrency में, एक साथ चल रहे दो accepts भी दोनों सफल होते हैं।

## Reproduce कैसे करें

```bash title="reproduce.sh" principle="Two pending requests, two accepts"
# patient A and patient B request the same slot
curl -sX POST $API/api/appointments/request -H "Authorization: Bearer $A" -H "Content-Type: application/json" \
  -d '{"doctorId":"'$DOC'","date":"2026-11-20","startTime":"10:30","visitingFor":"Checkup"}'
curl -sX POST $API/api/appointments/request -H "Authorization: Bearer $B" -H "Content-Type: application/json" \
  -d '{"doctorId":"'$DOC'","date":"2026-11-20","startTime":"10:30","visitingFor":"Fever"}'
# the doctor accepts both
curl -sX PATCH $API/api/appointments/respond -H "Authorization: Bearer $D" -H "Content-Type: application/json" -d '{"appointmentId":"'$ID_A'","status":"accepted"}'
curl -sX PATCH $API/api/appointments/respond -H "Authorization: Bearer $D" -H "Content-Type: application/json" -d '{"appointmentId":"'$ID_B'","status":"accepted"}'
# both return 200 "Appointment accepted"
```

आज के code के साथ अपेक्षित: दोनों accepts सफल, और `GET /api/appointments/slots` 10:30 को एक बार booked दिखाता है (map सिर्फ़ आख़िरी user रखता है)।

## Fix को क्या guarantee करना है

1. Timing कुछ भी हो, दूसरा accept `409` से fail हो।
2. एक request accept करने पर उस slot की बाकी अपने-आप deny हों।
3. Accept पर double click पहली बार error न दे और दूसरी बार no-op हो।

Implementation [Concurrency और double-booking](../booking-engine/03-concurrency-and-double-booking.md) में है।

## फ़ैसला

इसे **performance नहीं, correctness bug** मानें। कोई और booking feature जोड़ने से पहले partial unique index और atomic accept जोड़ें, और parallel race test को हमेशा CI में रखें।
