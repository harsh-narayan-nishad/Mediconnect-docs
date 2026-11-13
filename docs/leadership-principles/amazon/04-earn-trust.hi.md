# Earn Trust

> Leaders ध्यान से सुनते हैं, साफ़ बोलते हैं, और दूसरों से सम्मान से पेश आते हैं। वे खुलकर आत्म-आलोचक होते हैं, तब भी जब यह असहज या शर्मनाक हो।

## Interviewer क्या सुनता है
- आपने एक ऐसी समस्या उठाई जिसे छिपा सकते थे।
- आप defensive हुए बिना आत्म-आलोचक थे।

## Mediconnect कहानी — leak और template

- **Situation:** ये docs लिखते समय code review से पता चला कि `login` user का bcrypt hash और refresh token browser को लौटाता था, और public doctor search हर doctor का hash लौटाता था। अलग से, पूरा दिखने वाला doctor dashboard sample data दिखा रहा था।
- **Task:** तय करना कि project पर निर्भर लोगों को [teammates, mentor, reviewers] यह कैसे बताएँ।
- **Action:** [Security audit](../../research/01-security-audit.md) और [Challenges](../../syllabus/05-challenges.md) में गंभीरता, असर और सटीक fix के साथ साफ़-साफ़ लिखा। कहा कि doctor dashboard एक template है जिसमें सिर्फ़ sign-in जुड़ा है, demo को कुछ और जताने देने की जगह।
- **Result:** साफ़ उम्मीदें: "must fix" items पूरे होने तक कोई असली patient data नहीं। ईमानदार list से काम बाँटना भी आसान हुआ।

## Follow-ups
- *क्या असहज था?* — हाँ; code मेरा था। पहले खुद कहना किसी और के ढूँढने से बेहतर है।
- *काम करने के तरीके में क्या बदला?* — पहले safe defaults (`toJSON` transforms), और हर public route को "अगर कोई अजनबी इसे बुलाए तो?" से review करना।
