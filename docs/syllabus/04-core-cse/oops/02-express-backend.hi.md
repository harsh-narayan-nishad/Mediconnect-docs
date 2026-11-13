# Express backend

**OOPs · Express backend।** API सादे functions और ES modules में लिखी है, और classes Mongoose देता है। यह page OOP विचारों को code से जोड़ता है, फिर layered, testable design की ओर refactor दिखाता है।

## Classes जो आप पहले से इस्तेमाल करते हैं

| Class | यह क्या है | उदाहरण |
|---|---|---|
| `mongoose.Schema` | Type definition: fields, types, enums, defaults | `status: { enum: [...] }` वाला `appointmentSchema` |
| `mongoose.model("Appointments", schema)` | Schema से बनी एक **class** | `new Appointment({...})` एक instance बनाता है |
| Document instance | Data + व्यवहार (`save`, `validate`, `toJSON`) वाला object | `appointment.status = "accepted"; await appointment.save()` |
| Model पर static methods | Class-level methods | `Appointment.find`, `Doctor.findById` |
| `express.Router()` | Routes और middleware को group करने वाला object | `router.post('/request', verifyToken, requestAppointment)` |

## API में चार pillars

- **Encapsulation** — *आंशिक*। हर controller अपना logic रखता है, पर models हर field सबको दिखाते हैं: `login` `password` और `refreshToken` लौटाता है, और `updateDoctorProfile` `req.body` का कोई भी field स्वीकार करता है (patient नहीं, पर doctor अपनी `ratings` खुद set कर सकता है)। Schema-level `toJSON` transform और allow-list से ठीक करें।
- **Abstraction** — `verifyToken` JWT parsing छिपाता है: controllers बस `req.user.id` पढ़ते हैं।
- **Inheritance** — इस्तेमाल नहीं। Users और Doctors `fullname`, `email`, `password`, `phone`, `DOB`, `refreshToken` दोहराते हैं। Mongoose **discriminators** (एक collection में base `Account` schema और `Patient` व `Doctor` children) inheritance वाला विकल्प है; shared plugin वाले दो अलग schemas composition वाला।
- **Polymorphism** — `const Model = role === "doctor" ? Doctors : Users;` फिर `Model.findOne(...)`। दोनों classes एक जैसे messages का जवाब देती हैं, इसलिए login code दोनों के लिए चलता है।

## Request pipeline में patterns

```mermaid
flowchart LR
  Q(["request"]) --> CP["cookieParser<br/>decorates req.cookies"]
  CP --> J["express.json<br/>decorates req.body"]
  J --> C{"cors<br/>may reject"}
  C --> R["router<br/>front controller:<br/>picks the handler"]
  R --> V{"verifyToken<br/>may reject,<br/>decorates req.user"}
  V --> M{"multer<br/>may reject,<br/>decorates req.file"}
  M --> H["controller<br/>handles and responds"]
```

यह **chain of responsibility** है: हर कड़ी request संभालती है या आगे भेजती है। हर middleware `req` पर **decorator** का काम भी करता है।

## Refactor: single responsibility वाली layers

```js title="services/BookingService.js (proposed)" principle="Business rules in one class; controllers only translate HTTP"
export class BookingService {
  constructor({ appointments, doctors, clock }) {
    this.appointments = appointments; // repository
    this.doctors = doctors;           // repository
    this.clock = clock;               // injectable "now" for tests
  }

  async request({ userId, doctorId, date, startTime, visitingFor }) {
    const doctor = await this.doctors.byId(doctorId);
    if (!doctor) throw new NotFound("Doctor not found");
    const day = doctor.dayAvailability(date);          // method on the model
    if (!day?.hasSlot(startTime)) throw new BadRequest("Not a valid slot");
    if (this.clock.today() > date) throw new BadRequest("Past date");
    return this.appointments.createPending({ userId, doctorId, date, startTime, endTime: day.endOf(startTime), visitingFor });
  }

  async accept({ doctorId, appointmentId }) {
    // atomic: only succeeds if still pending AND no other accepted booking holds the slot (unique index)
    return this.appointments.transition(appointmentId, { from: "pending", to: "accepted", doctorId });
  }
}
```

क्या बदलता है:

| पहले | बाद में |
|---|---|
| Controller DB पढ़ता है, नियम लगाता है, response format करता है | Controller HTTP parse करता है → service बुलाता है → result/errors को status codes में बदलता है |
| `new Date()` बिखरा हुआ (और stories में module load पर जमा हुआ) | `clock` inject होता है: "now" का एक स्रोत, tests में आसानी से fake |
| हर जगह `res.status(400).json(...)` strings | Typed errors (`NotFound`, `BadRequest`, `Conflict`) error handler में एक बार map |
| Assignment से state बदलाव (`appointment.status = ...`) | `transition(from, to)` state machine लागू करता है |

## SOLID जाँच

| Principle | आज | Refactor के साथ |
|---|---|---|
| Single responsibility | Controllers HTTP + नियम + DB करते हैं | हर layer का एक काम |
| Open/closed | "cancelled" जोड़ने के लिए हर controller बदलना पड़ता है | State table में एक transition जोड़ें |
| Liskov | `Users` और `Doctors` दोनों `login` में चलते हैं | वही, अब shared base से औपचारिक |
| Interface segregation | Routes पूरे controllers import करते हैं | Services छोटे methods देते हैं |
| Dependency inversion | Controllers सीधे Mongoose models import करते हैं | Services repository interfaces पर निर्भर; tests in-memory fakes देते हैं |
