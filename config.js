// IRON BEN: הגדרות האתר. הכל כאן ציבורי. השרת: Cloudflare Worker (worker/), הסודות שם.
window.IRONBEN_CONFIG = {
  API_URL: "https://ironben-api.tomwilliams11991.workers.dev", // השרת של IRON BEN (מ-12.12.2026, במקום Supabase)
  BUCKET_PHOTOS: "ironben-lead-photos",
  BUCKET_RENDERS: "ironben-renders",

  // מספר וואטסאפ בפורמט בינלאומי בלי + ובלי 0 בהתחלה. לדוגמה: 972501234567
  WHATSAPP: "972549788277",
  PHONE_DISPLAY: "054-978-8277",
  EMAIL: "ironben.eindor@gmail.com",

  INSTAGRAM: "https://www.instagram.com/ironben.eindor",
  FACEBOOK: "https://www.facebook.com/IRONBENeindor",
  ADDRESS: "בית עובד, ליד נס ציונה",

  // מדידה. ריק = לא נטען כלום. GA4: מזהה שמתחיל ב-G-. Meta Pixel: מספר מהמנהל העסקי.
  // שימו לב: הפעלת GA או Meta Pixel מחייבת להוסיף את הדומיינים שלהם למדיניות האבטחה (CSP) בראש index.html ושאר הדפים
  GA_ID: "",
  META_PIXEL_ID: "",
  // Google Ads (חשבון IRON BEN 544-218-1443): התג, ופעולת ההמרה "איש קשר" (לחיצה על וואטסאפ / טלפון / מייל, או טופס הצעת מחיר)
  ADS_ID: "AW-18638836447",
  ADS_CONVERSION: "AW-18638836447/HJ5ICPCe9c0dEN-l2LdF",

  // רכז/ת נגישות (מופיע בהצהרת הנגישות). ריק = משתמש בטלפון ובמייל למעלה.
  A11Y_CONTACT_NAME: "",
  A11Y_STATEMENT_DATE: "אוקטובר 2026"
};
