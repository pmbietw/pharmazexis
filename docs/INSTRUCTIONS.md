
# Zexiss Pharma - मास्टर एडमिन सेटअप गाइड

सॉफ्टवेयर में मास्टर लॉगिन शुरू करने के लिए इन 3 स्टेप्स को पूरा करें:

## स्टेप 1: Firebase Authentication सेटअप
1. [Firebase Console](https://console.firebase.google.com/) पर जाएं।
2. अपना प्रोजेक्ट चुनें।
3. **Build > Authentication > Sign-in method** में जाएं।
4. **Email/Password** विकल्प को इनेबल (Enable) करें।

## स्टेप 2: मास्टर यूज़र बनाएं
लॉगिन क्रेडेंशियल सेट करें:
1. Authentication के **Users** टैब में जाएं।
2. **Add user** पर क्लिक करें।
3. Email: `shreesh@zexiss.com`
4. Password: एक सुरक्षित पासवर्ड बनाएं (जैसे: `Zexiss@2024`)

## स्टेप 3: मास्टर रोल असाइन करें (महत्वपूर्ण)
सॉफ्टवेयर को बताने के लिए कि आप मालिक हैं:
1. **Firestore Database** में जाएं।
2. `users` नाम का एक कलेक्शन बनाएं।
3. वहां एक डॉक्यूमेंट जोड़ें जिसकी **Document ID** वही हो जो आपके द्वारा बनाए गए यूज़र की **UID** है (यह Authentication टैब में ईमेल के पास दिखती है)।
4. उस डॉक्यूमेंट में ये फील्ड्स जोड़ें:
   - `displayName`: "Master Admin"
   - `email`: "shreesh@zexiss.com"
   - `role`: "SUPER_ADMIN"

---
*अब आप `shreesh@zexiss.com` से लॉगिन करके पूरे सिस्टम को कंट्रोल कर सकते हैं!*
