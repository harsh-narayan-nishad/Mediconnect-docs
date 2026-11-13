# Folder और component map

Mediconnect के तीनों codebases का हर folder, उसमें क्या है, और कौन-सी files जानने लायक हैं।

## API — `Mediconnect_backend-main/backend`

```mermaid
flowchart LR
  R["backend/"]
  R --> S["server.js<br/>app setup: cookies, JSON, CORS allow-list,<br/>route mounts, Mongo connect → listen(5000)"]
  R --> SE["seed.js<br/>wipes Doctors, inserts doctorslist.json"]
  R --> DL["doctorslist.json<br/>seed data, currently empty"]
  R --> CF["config/"] --> CL["cloudinary.js<br/>cloudinary.v2 configured from env"]
  R --> MW["middleware/"]
  MW --> AM["authMiddleware.js<br/>verifyToken: Bearer JWT → req.user, req.userId"]
  MW --> MM["multerMiddleware.js<br/>CloudinaryStorage: doctor uploads,<br/>folder medical_documents"]
  MW --> UM["uploadMiddleware.js<br/>memoryStorage: patient uploads"]
  MW --> EH["errorHandler.js<br/>JSON error handler, not mounted"]
  R --> MO["models/<br/>Mongoose schemas → classes"] --> MOF["Users.js · Doctors.js<br/>Appointments.js · Stories.js"]
  R --> RO["routes/<br/>URL → middleware, controller"] --> ROF["authRoutes.js · appointments.js<br/>doctorRoutes.js · doctorDashboardRoutes.js<br/>userDashboardRoutes.js · userRoutes.js<br/>storyRoutes.js"]
  R --> CO["controllers/<br/>request handlers with the business rules"]
  CO --> C1["authController.js<br/>register user/doctor, login, refresh"]
  CO --> C2["appointmentsController.js<br/>slots, request, respond, lists"]
  CO --> C3["doctorDashboardController.js<br/>search, profile, availability,<br/>uploads, shared docs"]
  CO --> C4["userDashboardController.js<br/>profile, appointments view, documents,<br/>grant access, public user"]
  CO --> C5["storyController.js<br/>submit + list stories"]
  R --> UT["utils/"] --> SG["slotGenerator.js<br/>generateTimeSlots(start, end, interval)<br/>→ 09:00, 09:30, …"]
```

## Patient app — `Medconnect-User-main`

```mermaid
flowchart LR
  R["src/ (patient app)"]
  R --> MJ["main.jsx<br/>HashRouter + App + Toaster"]
  R --> AR["App.jsx → routes.jsx<br/>/ · /login · /signup · doctor-search<br/>user-dashboard/:username · appointment<br/>qr-code-sharing · /doctors-page/:id<br/>/User-page/:id · /video"]
  R --> CO["components/"]
  CO --> PG["Pages/<br/>route-level screens"] --> PGF["Home.jsx · DoctorSearch.jsx<br/>DoctorsProfile.jsx · UserDashboard.jsx<br/>UserProfile.jsx · AppointmentSchedule.jsx"]
  CO --> LS["LoginSignup/<br/>Login.jsx, SignUp.jsx"]
  CO --> SL["Slider.jsx<br/>dashboard tabs: profile · appointments<br/>documents · QR"]
  CO --> SEC["AppointmentsSection.jsx · DocumentsSection.jsx<br/>PdfUpload.jsx · QrCodeGenerator.jsx"]
  CO --> VC["VideoConfrence.jsx<br/>ZEGOCLOUD room"]
  CO --> LAY["Navbar.jsx · DoctorSearchNavbar.jsx<br/>Footer.jsx · HeroSection.jsx<br/>FeatureSection.jsx · Pricing.jsx · Testimonials.jsx"]
  CO --> CH["Chat.jsx<br/>local-only feedback widget"]
  CO --> CUI["ui/<br/>shadcn: avatar, badge, button, calendar,<br/>card, dialog, tabs, toast"]
  R --> UI["ui/<br/>app widgets: search boxes, doctor cards,<br/>loaders, buttons"]
  R --> HK["hooks/use-toast.js<br/>toast store, module singleton"]
  R --> AF["utils/authFetch.js<br/>fetch + Bearer + 401 → refresh → retry"]
  R --> LU["lib/utils.js<br/>cn() = clsx + tailwind-merge"]
  R --> CN["constants/index.jsx<br/>static content: features,<br/>testimonials, QR image"]
```

## Doctor app — `Medconnect-Doctors-main`

```mermaid
flowchart LR
  R["src/ (doctor app)"]
  R --> AT["App.tsx<br/>BrowserRouter: / = SignIn, /signup,<br/>AppLayout routes /home, /profile, /calendar, …"]
  R --> LY["layout/<br/>AppLayout, AppHeader, AppSidebar, Backdrop"]
  R --> CX["context/<br/>ThemeContext: dark mode, localStorage<br/>SidebarContext"]
  R --> CO["components/"]
  CO --> AU["auth/<br/>SignInForm: role doctor<br/>SignUpForm: consent checkbox"]
  CO --> MD["MedicalData/<br/>dashboard widgets, sample data today"]
  CO --> UP["UserProfile/<br/>profile cards"]
  CO --> TB["charts/ · tables/ · form/ · ui/<br/>header/ · common/<br/>template building blocks"]
  R --> PG["pages/<br/>Dashboard/Home, Calendar (FullCalendar),<br/>UserProfiles, UI demo pages"]
  R --> IC["icons/<br/>SVGs imported as React components"]
```

## कौन क्या बुलाता है

| Screen | API calls |
|---|---|
| Patient · Login | `POST /api/auth/login` |
| Patient · Sign up | `POST /api/auth/register/user` (अलग host: देखें [Challenges](../syllabus/05-challenges.md)) |
| Patient · Search | `GET /api/doctors/doctors` |
| Patient · Doctor profile | `GET /api/doctors/doctors/:id`, `GET /api/stories/doctor/:id`, `GET /api/appointments/slots`, `POST /api/appointments/request`, `POST /api/stories/add` |
| Patient · Dashboard | `GET /api/user/dashboard/profile`, `/appointments`, `/documents`, `POST /documents/upload` |
| Patient · QR page | `GET /api/users/users/:id`, `GET /api/user/dashboard/documents/:id` |
| Doctor · Sign in / up | `POST /api/auth/login`, `POST /api/auth/register/doctor` |
| Doctor · Dashboard | अभी कोई नहीं |
