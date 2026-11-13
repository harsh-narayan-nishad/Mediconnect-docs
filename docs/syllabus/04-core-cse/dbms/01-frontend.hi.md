# Frontend

**DBMS · Frontend।** React apps MongoDB से सीधे बात नहीं करते, फिर भी database के फ़ैसले लेते हैं: local क्या रखना है, नतीजों में page कैसे करना है, और API के data का shape UI को कैसे चलाता है।

## Client-side storage: एक छोटा database

| `localStorage` में key | कौन लिखता है | कौन पढ़ता है | Notes |
|---|---|---|---|
| `token` | Login, `authFetch` refresh | हर protected call | Access JWT। |
| `user` | Login | Navbar, dashboard, QR generator | Login से लौटा **पूरा** user document, password hash समेत। सिर्फ़ `{ _id, fullname, role }` रखें। |
| `searchHistory` | `Search*.jsx` | Search dropdown | पुराने terms की array; हाथ से capped। |
| `chatMessages` | `Chat.jsx` | `Chat.jsx` | "Chat" सिर्फ़ local है: messages कभी server या doctor तक नहीं पहुँचते। |
| `selectedState_${user.id}` | `DropDown.jsx` | `DropDown.jsx` | हर user के लिए अलग key का इरादा, पर stored user में `id` नहीं `_id` है, इसलिए सब users `selectedState_undefined` share करते हैं। |

`localStorage` में कोई schema, transactions या expiry नहीं; values strings हैं (`JSON.stringify`)। इसे ऐसा cache मानें जो कभी भी मिट सकता है।

## Client की तरफ़ से pagination

`DoctorSearch.jsx` `page` और `limit=15` माँगता है, नई rows जोड़ता है, और `page >= totalPages` होने पर रुकता है:

```js title="src/components/Pages/DoctorSearch.jsx (condensed)" principle="Offset pagination + infinite scroll"
const { data } = await axios.get(`${API}/api/doctors/doctors`, { params: { page, limit: 15, search, city, specialization, language } });
setDoctors(prev => append ? [...prev, ...data.doctors] : data.doctors);
setHasMore(page < data.totalPages);
```

**Offset pagination की समस्या:** patient के scroll करते समय कोई doctor जुड़ जाए, तो बाद का हर page एक row खिसक जाता है; patient को duplicate दिखता है या एक छूट जाता है। **Cursor pagination** ("id X के बाद के 15 दो") इससे बचता है और server पर तेज़ है।

## Denormalised बनाम referenced data पढ़ना

- `GET /api/user/dashboard/appointments` एक **view** लौटाता है: `{ doctorName, date, time: "10:00 - 10:30", status, visitedFor }`। UI इसे सीधे render करता है।
- `GET /api/appointments/user` raw documents लौटाता है जिनमें `doctor` populated है (`fullname specialization`)। UI को schema पता होना चाहिए।

Views frontend को सरल बनाते हैं और backend को schema आज़ादी से बदलने देते हैं; raw documents schema को UI में leak करते हैं।

## User को दिखने वाली consistency

- Booking के बाद slot list दोबारा fetch नहीं होती, इसलिए तारीख़ बदलने तक slot "available" दिखता रहता है। सफल `POST` के बाद re-fetch (या optimistic रूप से "mine" mark करना) screen को database से consistent रखता है।
- Story submit होने के बाद page `data.story` को local रूप से सबसे ऊपर जोड़ता है: एक **optimistic** insert जो server पर stored चीज़ से मेल खाता है।

## Data के रूप में तारीख़ें

Date picker एक local `Date` देता है; app `dayjs(date).format("YYYY-MM-DD")` भेजता है, एक time-zone-free calendar date। "एक दिन" के लिए यही सही wire format है। API storage के लिए इसे UTC midnight `Date` बनाती है।
