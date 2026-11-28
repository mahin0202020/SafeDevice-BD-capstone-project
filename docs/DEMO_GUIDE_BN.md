# SafeService BD — Quick Demo (Offline Prototype, বাংলা)

## ০. সবচেয়ে সহজ উপায় (Supabase/Internet ছাড়াই চলে)

`public/demo/index.html` ফাইলটি browser-এ double-click করে খুললেই পুরো prototype চলে। (`npm run dev` চালালে `http://localhost:3000` খুললেই এখন সরাসরি এই demo আসে; `.next` cache থাকলে `.next` ফোল্ডার মুছে আবার `npm run dev` দিবে এবং browser-এ Ctrl+Shift+R চাপবে।)

Login: **Demo user** `01700-000000` / `demo123`, **Admin** `admin` / `admin123` (বা নতুন account খুলে নাও)। Data শুধু এই browser-এ থাকে।

User-এর features:
1. **IMEI Checker** — IMEI, Valid IMEI, Lost/Stolen Report Found, GD-linked thana (শহরসহ), contact number, GD Reference, map-এ GD thana ও নিকটতম thana। তোমার নাম/ফোন/location admin log-এ জমা হয়।
2. **Report lost phone** — IMEI, brand/model, তারিখ, thana, GD নম্বর/তারিখ ও GD copy (PDF/PNG/JPG) upload।
3. **GD screening** — upload করা ফাইলের উপর আসল rule-based check: ফাইলের ধরন, PDF-এর edit history (একাধিক save), Canva/Photoshop/iLovePDF ইত্যাদির signature, তৈরি বনাম পরিবর্তনের তারিখ, GD নম্বরের format, তারিখ মিল, একই GD অন্য ফোনে ব্যবহার হয়েছে কি না। ফল: Format recognised / Uncertain / Possible tampering। এটি trained ML model নয় এবং চূড়ান্ত সিদ্ধান্ত নয়।
4. **My reports** — Submitted → GD screening → Admin review / GD system match → Verified stepper; "I got my phone back" button।
5. **Buyer checklist**, **Risk areas**, **Nearest thana**, notification bell, dark mode।

Admin-এর features: **Review queue** (screening দেখে Verify/Reject), **Check activity** (কে কোন IMEI check করেছে: নাম, ফোন, current location, map), **Reported devices** (search + CSV), **GD connection** (simulated GD registry), **Audit log**, Risk areas।

**GD online app connect হলে:** GD নম্বর, thana ও তারিখ existing GD record-এর সাথে auto match করে report সঙ্গে সঙ্গে verified হয়ে যায় (GD connection switch দিয়ে simulate করা যায়)। Match না হলে বা document flagged হলে admin review-এ যায়।

Demo-র ক্রম: User login → `356789123456780` check → Report lost phone → "Fill sample: GD that exists in the GD system" → একটি PDF দিয়ে submit (auto-verified) → আরেকটি sample (GD not in system) submit (admin review) → logout → Admin → Review queue → Verify → Check activity-তে নিজের check দেখাও।

নোট: `356789123456789`-এর Luhn check digit ভুল, তাই সেটি ইচ্ছাকৃতভাবে "Invalid IMEI" দেখায় (validation কাজ করছে দেখাতে)। Valid উদাহরণ হিসেবে `…780` ব্যবহার করবে। Internet থাকলে আসল OpenStreetMap map আসে; না থাকলে schematic map আসে। সব নাম, ফোন, GD ও thana coordinate কাল্পনিক/আনুমানিক।

---

# SafeService BD — আগামীকালের Project Overview Demo (বাংলা)

## ১. Demo চালুর আগে

- Supabase SQL Editor-এ `supabase/migrations/0001_schema.sql` এবং এরপর `supabase/migrations/0002_reports.sql` রান করা থাকতে হবে।
- `.env.local`-এ `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `IMEI_HMAC_SECRET` থাকতে হবে।
- অ্যাপে একটি account দিয়ে login করতে হবে।
- `npm install` (প্রথমবার হলে), তারপর `npm run dev` চালিয়ে `http://localhost:3000` খুলবে।

## ২. Sample data তৈরি

1. Dashboard → **Prepare project demo** খুলবে (`/dashboard/demo`)।
2. **Load demo data** চাপবে।
3. দুইটি fictional record তৈরি হবে: একটি `verified`, একটি `pending`। একই account-এর অধীনে record তৈরি হয়; অন্য account-এর report data দেখা যায় না।
4. পেজে দেওয়া IMEI copy করে IMEI Checker-এ পরীক্ষা করবে।

Sample IMEI:

- Verified demo: `356789123456780` — GD `DEMO-TURAG-125`
- Pending demo: `351132103228082`
- Under review demo: `357409096804572`
- No-match test: `358294065205996`

এই সবগুলোই presentation-এর জন্য synthetic fixture; এগুলো কোনো বাস্তব IMEI ownership, GD বা police record নির্দেশ করে না।

## ৩. Presentation flow (৩–৫ মিনিট)

1. **Problem:** ব্যবহৃত ফোন কেনার আগে ক্রেতা বুঝতে পারে না ফোনটি হারানো/চুরি হিসেবে রিপোর্ট করা হয়েছে কি না।
2. **Lost/Stolen Report:** ব্যবহারকারী IMEI, brand/model, হারানোর তারিখ, থানার নাম, GD নম্বর/তারিখ এবং optional Online GD PDF জমা দিতে পারে।
3. **GD screening:** Python service PDF-এর text/metadata ও কিছু consistency signal দেখে rule-based screening করে। এটি trained ML model নয়; একটি নমুনা GD format থেকে rule তৈরি হয়েছে। Scanned image-only PDF এখনো OCR করে না।
4. **Admin review:** screening result চূড়ান্ত সিদ্ধান্ত নয়; admin manual review প্রয়োজন।
5. **IMEI Checker:** verified sample IMEI দিলে reported warning এবং matching GD number/date/thana label দেখাবে; pending sample দিলে potential-risk result দেখাবে; no-match sample দিলে SafeService BD-তে matching report পাওয়া যায়নি দেখাবে।
6. **Privacy / limitation:** buyer-এর কাছে reporter-এর নাম/ফোন দেখানো হয় না। App বাংলাদেশ পুলিশ বা BTRC-এর database-এ connected নয়।

## ৪. গুরুত্বপূর্ণ সীমাবদ্ধতা — Supervisor-কে পরিষ্কার করে বলবে

- Demo records synthetic; `DEMO-` prefix ও UI warning দিয়ে চিহ্নিত।
- Demo thana name/location official directory নয়; তাই কোনো real station phone number/address দেখানো হয় না।
- Current GD screening rule-based PDF consistency screening; ML training সম্পন্ন হয়নি।
- Current PDF flow text-based; scanned/image-only PDF-এর জন্য OCR এখনো যোগ করা হয়নি।
- IMEI lookup শুধু SafeService BD-এর database-এ জমা report-এর সঙ্গে match করে; এটি global IMEI blacklist বা BTRC/Police verification নয়।

## ৫. আগামী সপ্তাহের কাজ

1. বাংলাদেশ পুলিশের প্রকাশিত station directory থেকে থানার নাম, ঠিকানা ও ফোন নম্বর সংগ্রহ করে source ও verification date-সহ curated dataset তৈরি।
2. অনুমোদিত/নিজস্ব sample থেকে authentic এবং controlled-tampered GD PDF dataset তৈরি; NID, ফোন, ঠিকানা ও ব্যক্তিগত তথ্য redact করা।
3. OCR pipeline যোগ করে scanned PDF থেকে Bangla/English text extract করা এবং confidence/low-quality handling যোগ করা।
4. PDF metadata, text-layout, QR/URL, font এবং image features দিয়ে feature dataset তৈরি; Logistic Regression/Random Forest baseline train করা।
5. Precision, recall, F1-score, confusion matrix ও cross-validation দিয়ে evaluation করা; false positive কমানোর পরিকল্পনা করা।
6. GD-linked police station details-কে verified source ছাড়া official হিসেবে না দেখিয়ে admin verification workflow-তে যুক্ত করা।

## ৬. Supervisor-কে বলার সংক্ষিপ্ত বক্তব্য

“Currently, the platform supports lost/stolen phone reporting, rule-based screening of text-based Online GD PDFs, IMEI matching against reports stored in our own database, and an admin review workflow. For tomorrow’s overview, I have added synthetic demo records to demonstrate verified, pending and no-match IMEI scenarios, including the GD number and associated thana label. This is not a trained ML model and it is not connected to Bangladesh Police or BTRC. Next week, I plan to work on verified police-station data, OCR for scanned GD documents, dataset preparation, baseline ML training and evaluation.”
