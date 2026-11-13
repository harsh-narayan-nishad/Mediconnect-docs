# Frontend

**OOPs · Frontend।** React code ज़्यादातर functions है, classes नहीं, पर object-oriented विचार सब मौजूद हैं: components में encapsulation, inheritance की जगह composition, props से polymorphism, और doctor app की TypeScript में interfaces।

## UI में चार pillars

| Pillar | Mediconnect में कहाँ दिखता है |
|---|---|
| **Encapsulation** | `DoctorProfile` `slots`, `selectedSlot`, `showDialog` और `loading` को `useState` में private रखता है; parent सिर्फ़ route `id` देता है। |
| **Abstraction** | `authFetch(url, options)` token header, 401 → refresh → retry का खेल, और login पर redirect छिपाता है। Callers को "logged-in fetch" दिखता है। |
| **Inheritance → composition** | कोई base component extend नहीं करता। `Card`, `Dialog`, `Tabs`, `Calendar`, `Button` (shadcn/Radix) pages में जोड़े जाते हैं। |
| **Polymorphism** | `Button` `variant` (`default`, `destructive`, `outline` …) लेता है और `class-variance-authority` से अलग classes render करता है; toast `variant: "destructive"` लेता है। एक interface, अलग व्यवहार। |

## Design patterns जिन पर उँगली रख सकते हैं

- **Compound components:** `<Dialog><DialogTrigger/><DialogContent><DialogHeader/><DialogFooter/></DialogContent></Dialog>` — हिस्से context से state share करते हैं, जैसे सहयोगी inner classes वाला object।
- **Observer:** आख़िरी card दिखने पर `IntersectionObserver` search page को बताता है; `useToast` एक छोटा pub/sub store है जिसे `Toaster` subscribe करता है।
- **Adapter:** `authFetch` सादे `fetch` API को "authenticated fetch" में बदलता है; API का `getUserAppointments` raw documents को view (`doctorName`, `time`) में बदलता है।
- **Singleton:** `hooks/use-toast.js` का `toast` store module-level singleton है जिसे हर component share करता है।
- **Higher-order wrapper:** doctor app में `ThemeContext` और `SidebarContext` tree को लपेटकर state inject करते हैं, decorator की तरह।

## Doctor app में interfaces (TypeScript)

```ts title="src/components/MedicalData/RecentAppointments.tsx" principle="Type the data, not the widget"
interface Patient {
  id: number;
  name: string;
  age: number;
  condition: string;
  doctor: string;
  status: "Admitted" | "Discharged" | "Under Treatment";
  image: string;
}
```

`status` का union type एक बंद set है, Java के `enum` जैसा विचार। API का appointment status अलग set है (`pending | accepted | denied | completed`), जो संकेत है कि यह widget अभी template data दिखाता है; API client और UI के बीच एक `AppointmentStatus` type share करने से यह mismatch compile error बन जाता।

## जहाँ design leak होता है

- **God component:** `DoctorsProfile.jsx` (~490 lines) doctor, stories और slots fetch करता है, book करता है, stories submit करता है और tabs layout करता है। इसे `useDoctor(id)`, `useSlots(id, date)`, `useBooking()` hooks और छोटे components में बाँटने से हर एक की एक ज़िम्मेदारी होती है।
- **Duplication:** तीन search components (`Search.jsx`, `Search2.jsx`, `Search3.jsx`) और दो loaders एक ही history logic दोहराते हैं। Props (`onSubmit`, `navigateTo`) वाला एक component polymorphic version है।
- **Leaky state:** components पाँच जगह सीधे `JSON.parse(localStorage.getItem("user"))` पढ़ते हैं। `user`, `login()`, `logout()` वाला `AuthContext` इसे एक object में encapsulate करेगा।
