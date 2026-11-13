# Uber की लीडरशिप

नीचे के आठ headings Uber के प्रकाशित cultural norms से हैं। हर एक के नीचे का text मौलिक है: यह बताता है कि product Mediconnect होने पर उस norm का क्या मतलब है, एक platform जो booking, records और video consultations के लिए patients को doctors से जोड़ता है।

## We build globally, we live locally.

**Mediconnect में:** एक platform, पर हर clinic और शहर अलग है।

- `city` और `languagesSpoken` से search, ताकि patients को पास के, अपनी भाषा बोलने वाले doctors मिलें।
- Slots doctor के अपने time zone में बनते हैं, server के नहीं।
- स्थानीय नियम (consent, telemedicine guidelines) design का हिस्सा हैं, बाद का विचार नहीं।

**पूछने लायक सवाल:** क्या यह छोटे शहर के clinic के लिए उतना ही चलता है जितना बड़े अस्पताल के लिए?

## We are customer obsessed.

**Mediconnect में:** दो customers हैं, patients और doctors, और दोनों को platform पर भरोसा होना चाहिए।

- Patients: सही bookings, private records, साफ़ fees।
- Doctors: requests accept या deny करने के लिए असली inbox (आज doctor app में नहीं), double-booked slots नहीं।
- हर public route patient की तरफ़ से review होता है: "यहाँ कोई अजनबी क्या देख सकता है?"

## We celebrate differences.

**Mediconnect में:** patients भाषा, उम्र, क्षमता और technology में सहजता में अलग हैं।

- Jargon की जगह सरल शब्द; slot buttons पर बड़े tap targets।
- सिर्फ़ docs नहीं, product की भाषाएँ भी English और हिन्दी (और आगे)।
- Accessible components (Radix dialogs, keyboard से चलने वाले controls)।

## We do the right thing. Period.

**Mediconnect में:** health data के साथ सही काम optional नहीं है।

- Leak हुआ ZEGOCLOUD secret तुरंत rotate करें।
- किसी भी route से password hashes और refresh tokens लौटाना बंद करें।
- Listing से पहले doctors verify करें; किसी को बिना जाँच doctor के रूप में register न होने दें।

## We act like owners.

**Mediconnect में:** सिर्फ़ file नहीं, पूरा flow own करें।

- जो booking बनाता है वही उसके race test, monitoring और failure messages का owner है।
- Root cause ठीक करें (`storyController.js` में जमी घड़ी), सिर्फ़ लक्षण नहीं।
- हर हिस्से को ज़्यादा साफ़ छोड़ें: एक API base URL, एक error format।

## We persevere.

**Mediconnect में:** कुछ समस्याओं में कई कोशिशें लगती हैं।

- Free-tier cold starts, time zones और concurrency के एक-line fixes नहीं हैं; मापें, बदलें, फिर मापें।
- बड़े fixes (records service, consent ledger) आने तक छोटे क़दमों में ship करते रहें।
- जब vendor या host fail हो, fallback रखें (appointment पर phone number)।

## We value ideas over hierarchy.

**Mediconnect में:** सबसे अच्छा विचार जीतता है, चाहे कहीं से आए।

- Scheduling के बारे में doctor या receptionist का feedback availability model को बदल सकता है।
- Design proposals लिखे जाते हैं (जैसे [booking engine](../../booking-engine/README.md) docs) ताकि कोई भी उन्हें चुनौती दे सके।
- असहमतियाँ titles से नहीं, tests और data से सुलझती हैं।

## We make big bold bets.

**Mediconnect में:** बुनियाद मज़बूत होने के बाद कुछ दाँव लगाने लायक हैं।

- Recordings और e-prescriptions के साथ telemedicine।
- National health records (ABDM) से integration।
- एक शहर से देश तक scaling ([लाखों तक scaling](../../architecture/05-scaling-to-millions.md)), सिर्फ़ correctness और privacy साबित होने के बाद।
