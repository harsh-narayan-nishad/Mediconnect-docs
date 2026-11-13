# 03 · Node.js और Express

Backend सवाल, Mediconnect API (Express 4, ES modules, Mongoose 8) के साथ जवाब।

## Express की बुनियाद

| सवाल | जवाब | Mediconnect में |
|---|---|---|
| Middleware क्या है? | एक function `(req, res, next)` जो request पढ़/बदल सकता है, जवाब दे सकता है, या `next()` से control आगे भेज सकता है। | `cookieParser`, `express.json`, `cors`, `verifyToken`, `multer`। |
| क्या क्रम मायने रखता है? | हाँ: middleware registration के क्रम में चलते हैं। | Controllers के `req.body` पढ़ने से पहले `express.json()` चलना चाहिए; `req.user` चाहने वाले handlers से पहले `verifyToken`। |
| Router बनाम app? | `express.Router()` routes को group करता है; `app.use('/api/appointments', router)` से mount। | `/api/*` के नीचे सात routers। |
| Errors कैसे संभाले जाते हैं? | Sync code में throw error middleware `(err, req, res, next)` तक पहुँचता है; Express 4 में async errors पकड़कर `next(err)` को देने पड़ते हैं। | हर controller का अपना `try/catch`; `errorHandler.js` है पर mounted नहीं। |
| `req.params` बनाम `req.query` बनाम `req.body`? | Path segments / query string / parsed body। | `/doctors/:id`, `/slots?doctorId&date`, booking JSON body। |

## समझाने लायक patterns

- आज **controller → model**; testable version **controller → service → repository** है ([OOPs · Express backend](../syllabus/04-core-cse/oops/02-express-backend.md))।
- **Validation:** आज Mongoose schemas के अलावा कुछ नहीं। हर route पर `zod`/`joi` से database छूने से पहले गलत input `400` के साथ reject करें।
- **Idempotency:** `PUT` replace करता है (grant access) और दोहराना सुरक्षित है; `POST /request` नहीं, इसलिए `Idempotency-Key` जोड़ें।
- **Uploads:** `multer.memoryStorage()` (RAM में buffer) बनाम `CloudinaryStorage` (stream)। हमेशा `limits.fileSize` set करें।

## Performance और scaling

| सवाल | जवाब |
|---|---|
| क्या Node single-threaded है? | JavaScript हर process में एक thread पर चलता है; I/O और कुछ काम (bcrypt, DNS) libuv pool इस्तेमाल करते हैं। CPU-heavy code हर request को रोकता है। |
| सारे CPU cores कैसे इस्तेमाल करें? | कई processes: `node:cluster`, PM2, या load balancer के पीछे कई container instances। चलता है क्योंकि sessions JWTs हैं। |
| धीमा endpoint कैसे ढूँढें? | हर route की latency log करें; CPU profiles के लिए `--inspect` / clinic.js; scans के लिए MongoDB `explain()` देखें। |
| क्या cache करेंगे? | हर query के doctor cards (60 s), हर (doctor, date) की slot lists, accept/cancel पर invalidate — कई instances होने पर Redis में, process memory में नहीं। |
| Graceful shutdown? | `SIGTERM` पर: नए connections बंद (`server.close`), चल रही requests पूरी, Mongo बंद, exit। |

## Mediconnect-विशेष सवाल

1. *Server `mongoose.connect` resolve होने के बाद ही listen क्यों करता है?* — ताकि database के बिना कोई request serve न हो; trade-off धीमा cold start है।
2. *`GET /appointments/slots` public है पर optional token क्यों पढ़ता है?* — Availability कोई भी देख सकता है; logged-in patient अतिरिक्त रूप से देखता है कि कौन-सा slot "mine" है।
3. *Upload के दौरान Cloudinary down हो तो?* — `upload_stream` error के साथ callback देता है और API 500 लौटाती है; buffered file खो जाती है। Backoff के साथ retry या direct-to-storage upload बेहतर है।
4. *Notifications कैसे जोड़ेंगे?* — Accept/deny के बाद event emit करें; worker email/SMS भेजे; request path कभी इंतज़ार न करे।
5. *`req.user` कहाँ से आता है?* — `verifyToken` JWT decode करके `req.user = { id, role, iat, exp }` और `req.userId` set करता है।

## Coding exercises

- `requireRole(...roles)` middleware लिखें।
- Async wrapper `asyncHandler(fn)` लिखें जो rejections को `next` तक भेजे।
- एक central error handler mount करें जो `NotFound`, `BadRequest`, `Conflict` और Mongo `E11000` को status codes में बदले।
- `/api/auth/login` पर `express-rate-limit` जोड़ें (10 requests/minute/IP)।
