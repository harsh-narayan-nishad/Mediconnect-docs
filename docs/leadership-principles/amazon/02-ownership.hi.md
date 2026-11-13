# Ownership

> Leaders owners होते हैं। वे लंबी अवधि सोचते हैं और छोटे नतीजों के लिए लंबी value नहीं गँवाते। वे कभी नहीं कहते "यह मेरा काम नहीं है।"

## Interviewer क्या सुनता है
- आपने अपने दिए हिस्से से आगे ज़िम्मेदारी ली।
- आपने launch के बाद के बारे में सोचा: operations, failures, maintenance।

## Mediconnect कहानी — पूरे booking flow का owner बनना

- **Situation:** Booking feature "चलता" था: patient slot request करके dashboard पर देख सकता था। Doctor की तरफ़, edge cases और operations किसी का साफ़ काम नहीं थे।
- **Task:** Booking को सिर्फ़ demo-लायक नहीं, शुरू से अंत तक भरोसेमंद बनाना।
- **Action:** हर actor बनकर flow चला। पाया कि doctor app में accept या deny की screen नहीं है, accept कभी मौजूदा accepted booking नहीं जाँचता, `slotInterval: 0` server को लटका देगा, और free host का cold start पहली slot fetch को सेकंडों का बना देता है। [Booking engine](../../booking-engine/README.md) design लिखा: state machine, unique index, save पर validation, loading states, और race test।
- **Result:** जहाँ एक "done" checkbox था वहाँ एक साफ़, प्राथमिकता वाला plan; सबसे गंभीर item (double-booking) का ठोस, testable fix।

## Follow-ups
- *छोटी अवधि में क्या छोड़ा?* — Booking सही होने तक नए features रुके।
- *कैसे पक्का करोगे कि यह ठीक रहे?* — Invariant database में है, और race test CI में चलता है।
