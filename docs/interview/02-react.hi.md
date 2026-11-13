# 02 · React

React सवाल, patient app (React 18, Vite, React Router 7, shadcn/ui) और doctor app (React 18 + TypeScript) के साथ जवाब।

## Hooks और effects

| सवाल | जवाब | Mediconnect में |
|---|---|---|
| `useEffect` कब चलता है? | Render commit के बाद; dependency बदलने पर फिर; cleanup अगले effect से पहले और unmount पर चलता है। | `selectedDate` या `doctorId` बदलने पर `DoctorsProfile` slots दोबारा fetch करता है। |
| Effects को cleanup क्यों चाहिए? | Leaks और unmount के बाद updates से बचने के लिए (listeners, timers, observers)। | `Chat.jsx` अपना `mousedown` listener हटाता है; `QrCodeGenerator` अपना interval साफ़ करता है। |
| Effects में race? | दो fetches चल रहे हैं; धीमा, पुराना वाला नई state overwrite कर सकता है। | Typing के दौरान search। Fix: `AbortController` या cleanup में `ignore` flag। |
| `useCallback` / `useRef`? | स्थिर function identity / एक mutable डिब्बा जो renders के पार बचे पर render न कराए। | Infinite scroll के लिए `lastDoctorRef` callback ref + `observer` ref। |
| State lift करना बनाम context? | सबसे नज़दीकी common parent तक lift करें; app-wide data के लिए context। | Logged-in user पाँच components में `localStorage` से पढ़ा जाता है — `AuthContext` साफ़ version होगा। |

## Rendering और performance

- **Lists:** स्थिर `key`s (`_id`, index नहीं) ताकि doctors जुड़ने पर React rows दोबारा इस्तेमाल करे।
- **लंबी lists:** infinite scroll DOM nodes जोड़ता जाता है; virtualization (`react-window`) सिर्फ़ दिखने वाले cards render करता है।
- **बेकार requests से बचें:** search input debounce करें; बीती तारीख़ के slots fetch न करें (server वैसे भी `[]` लौटाता है)।
- **Code splitting:** video page के लिए `React.lazy` ताकि ZEGOCLOUD SDK main bundle में न हो।
- **Batching:** React 18 async handlers में `setState` calls batch करता है, इसलिए `setLoading(false); setShowDialog(false)` एक बार render होते हैं।

## Forms और UX

- Sign-up के लिए controlled inputs (`value` + `onChange`); submit से पहले validation (passwords मेल खाएँ)।
- `loading` के दौरान submit button disable करें ताकि double clicks से double bookings न हों; server को फिर भी सुरक्षित होना चाहिए।
- Generic "Something went wrong" की जगह server messages (`data.message`) toast में दिखाएँ।

## Routing

| सवाल | जवाब |
|---|---|
| HashRouter बनाम BrowserRouter? | Hash routes कभी server तक नहीं जाते, इसलिए static hosting को rewrites नहीं चाहिए (Netlify पर patient app)। BrowserRouter साफ़ URLs देता है पर `index.html` fallback चाहिए (doctor app)। |
| Routes के बीच data भेजना? | URL params (`/doctors-page/:id`), query strings, या router state (`navigate('/doctor-search', { state: { searchTerm } })`)। Router state reload पर खो जाती है; URL params नहीं। |
| Protected routes? | Routes को ऐसे component में लपेटें जो auth जाँचकर `/login` पर redirect करे। Mediconnect इसकी जगह API के 401s पर निर्भर है। |

## Component design सवाल

1. *`DoctorsProfile.jsx` (≈ 490 lines) को कैसे बाँटेंगे?* — `useDoctor(id)`, `useStories(id)`, `useSlots(id, date)`, `useBooking()` hooks; `<SlotPicker>`, `<StoryList>`, `<StoryForm>`, `<BookingDialog>` components।
2. *तीन search components हैं — कैसे मिलाएँ?* — एक `<SearchBox onSearch history navigateTo />`; history logic `useSearchHistory()` hook में।
3. *Doctor app में API को type कैसे करें?* — Shared `Appointment`, `AppointmentStatus` types और typed client; फिर template का `Patient` type अपना mismatch compile time पर दिखाता है।
