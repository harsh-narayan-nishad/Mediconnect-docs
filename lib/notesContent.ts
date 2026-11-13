/**
 * Interview notes: how core CS subjects show up in Mediconnect, and what each choice costs.
 * Plain data, so the docs home page renders it the same way in every place.
 */
export interface NoteItem {
  topic: string;
  /** Where it appears in this project. */
  used: string;
  /** What was given up for it. */
  tradeoff: string;
}
export interface NoteSection {
  id: string;
  title: string;
  summary: string;
  items: NoteItem[];
}

export const NOTES: NoteSection[] = [
  {
    id: "cn",
    title: "Computer Networks",
    summary: "How the patient app, the doctor app, the Express API, MongoDB, Cloudinary and ZEGOCLOUD talk to each other.",
    items: [
      { topic: "HTTP request / response and REST", used: "Both React apps call the Express API with JSON over HTTPS: GET /api/doctors/doctors to search, POST /api/appointments/request to book, PATCH /api/appointments/respond for the doctor's answer.", tradeoff: "Stateless calls are easy to scale and debug, but the server cannot push a 'your appointment was accepted' update; the patient only sees it on the next fetch." },
      { topic: "CORS with credentials", used: "server.js allows only the origins listed in ALLOWED_ORIGINS and sets credentials: true, so the browser may send the HttpOnly refresh-token cookie cross-site (Netlify → Render).", tradeoff: "Cross-site cookies need SameSite=None; Secure, which the code only turns on when ALLOWED_ORIGINS equals one exact URL. Adding a second origin silently breaks refresh." },
      { topic: "Access token + refresh cookie", used: "Login returns a JWT (stored in localStorage) and sets a refreshToken cookie. authFetch retries once through POST /api/auth/refresh-token when a call returns 401.", tradeoff: "Bearer tokens are simple and work across origins, but localStorage is readable by any XSS. The cookie half is safer, yet the access token lives 30 days, which removes most of the benefit." },
      { topic: "Direct third-party traffic", used: "Uploads go browser → API (multer, in memory) → Cloudinary; video calls go browser ↔ ZEGOCLOUD over WebRTC without touching the API.", tradeoff: "Routing files through the API is simpler to authorise but doubles the bandwidth; signed direct uploads would offload it. WebRTC is peer-to-peer and low-latency but needs TURN servers on strict networks." },
      { topic: "Cold starts and latency", used: "The API runs on Render's free tier (backend-453n.onrender.com), which sleeps when idle; the first request after a pause takes several seconds.", tradeoff: "Zero cost, but the first doctor search of the day feels broken. A paid instance or a keep-warm ping fixes it, at a price." },
    ],
  },
  {
    id: "os",
    title: "Operating Systems",
    summary: "Processes, the event loop, memory and time as they affect a booking platform.",
    items: [
      { topic: "Single-threaded event loop", used: "Express runs every request on one Node.js event loop; await on Mongoose and Cloudinary yields so other requests run meanwhile.", tradeoff: "No locks or threads to manage, but a CPU-heavy job (e.g. generating a PDF report) would block every patient. Such work belongs in a worker or a queue." },
      { topic: "Race conditions (check-then-act)", used: "requestAppointment first reads accepted appointments, then inserts a new one. Two patients clicking the same slot can both pass the check.", tradeoff: "Simple code, but it is a classic TOCTOU race. A unique index or an atomic findOneAndUpdate makes the database the single arbiter." },
      { topic: "Memory buffering", used: "The patient upload route uses multer.memoryStorage(), so the whole file sits in RAM before it is streamed to Cloudinary.", tradeoff: "Fast and needs no disk, but ten 20 MB uploads at once is 200 MB on a 512 MB free instance. A file-size limit or streaming upload is required." },
      { topic: "Clocks and time zones", used: "Slots are 'HH:MM' strings; the weekday comes from new Date(date).toLocaleString on the server, and storyController reads the current time once when the module loads.", tradeoff: "Strings are easy to compare, but the server's time zone (UTC on Render) decides the weekday, and a module-level 'now' is frozen until the process restarts." },
      { topic: "Process lifecycle", used: "server.js starts listening only after mongoose.connect succeeds; seed.js opens and closes its own connection.", tradeoff: "Prevents serving requests without a database, but there is no graceful shutdown or reconnect strategy, so a dropped Atlas connection surfaces as 500s." },
    ],
  },
  {
    id: "oop",
    title: "Object-Oriented Programming",
    summary: "Where classes, encapsulation and polymorphism appear (and where plain functions were chosen instead).",
    items: [
      { topic: "Models as classes", used: "Each Mongoose model (Users, Doctors, Appointments, Stories) is a class: new Appointment({...}).save(), with schema-level validation and enums such as status: pending | accepted | denied | completed.", tradeoff: "Validation lives next to the data, but business rules (who may change a status) are scattered in controllers instead of methods on the model." },
      { topic: "Polymorphism by role", used: "login picks the model at run time: const Model = role === 'doctor' ? Doctors : Users. Both expose the same findOne / compare / save shape.", tradeoff: "One login route for two kinds of account, but the role comes from the request body, so the server trusts the client to say which table to search." },
      { topic: "Middleware as the chain of responsibility", used: "verifyToken → multer upload → controller: each link either handles the request or passes it on with next().", tradeoff: "Small, reusable pieces; but the order matters and errors inside a link must be caught or the request hangs." },
      { topic: "Encapsulation leaks", used: "login returns the whole user document, including the bcrypt hash and refreshToken, and updateDoctorProfile writes req.body straight into the document.", tradeoff: "Less code, but internal fields escape. A toJSON transform and an allow-list of editable fields restore encapsulation." },
      { topic: "Composition in the UI", used: "The patient app composes shadcn/Radix primitives (Card, Dialog, Tabs, Calendar) into pages like DoctorsProfile.", tradeoff: "Consistent, accessible building blocks, but a 490-line page component mixes fetching, state and layout; custom hooks would separate them." },
    ],
  },
  {
    id: "dbms",
    title: "Database Management Systems",
    summary: "How MongoDB stores doctors, patients, appointments and medical-document access.",
    items: [
      { topic: "Document model and references", used: "Appointments reference Users and Doctors by ObjectId and are populated on read (populate('doctor', 'fullname specialization')).", tradeoff: "Flexible schema and easy joins at read time, but populate is N extra queries; hot read paths may need denormalised fields like doctorName." },
      { topic: "Embedded arrays", used: "A patient's documents (file URL, author, access list with expiry) are embedded inside the Users document; a doctor's availability (day, timeRanges, slotInterval) is embedded in Doctors.", tradeoff: "One read gets everything, but the document grows without limit (16 MB cap) and access checks cannot use an index." },
      { topic: "Indexes and search", used: "Doctor search uses case-insensitive $regex over name, description and specialization with skip/limit pagination.", tradeoff: "No setup, but unanchored regex scans every document and skip gets slower with each page. A text or Atlas Search index plus cursor pagination scales." },
      { topic: "Consistency without transactions", used: "Booking inserts an appointment, then pushes its id into both Users.appointments and Doctors.appointments in separate writes.", tradeoff: "Three writes are simple, but a crash between them leaves dangling references. A multi-document transaction, or dropping the duplicated arrays and querying by field, removes the problem." },
      { topic: "Integrity rules", used: "Uniqueness exists only on email. One story per (user, doctor) and one booking per (doctor, date, startTime) are enforced in code.", tradeoff: "Easy to change, but code checks race. Compound unique indexes make the database guarantee them." },
    ],
  },
];
