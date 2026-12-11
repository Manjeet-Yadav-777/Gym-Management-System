# Product Requirements Document (PRD) — GymMS

> **Vision:** Ek aisa all-in-one, super-fast Gym Management System jo gym owners ke daily register, Excel, aur manual WhatsApp follow-ups ke chaos ko khatam kare — aur **fee leakage rok kar seedha revenue badhaye**.

---

## 1. Target Audience
- Independent Gyms & Fitness Centers (100 – 2,000+ members)
- CrossFit Boxes, Yoga/Zumba Studios, Martial Arts Academies
- Multi-branch Gym Chains

---

## 2. Gym Owners ki Top 6 Real Problems (Pain Points)
1. **Fee Leakage & Free Riders:** Membership expire hone ke baad bhi log gym aate rehte hain kyunki receptionist ko pata nahi chalta.
2. **Manual Renewal Follow-ups:** Har roz WhatsApp par manually yaad dilana padta hai; time waste hota hai aur renewals miss hote hain.
3. **Cash/UPI Hisaab ki Gadbadi:** Din ke end mein pata nahi chalta kitna Cash aaya, kitna UPI, aur kitna staff ne discount/entry miss ki.
4. **Walk-in Leads Kho Jaana:** Daily 5–10 log gym dekhne aate hain, diary mein number likha rehta hai aur koi follow-up nahi hota.
5. **Trainer & PT Commission Mess:** Kis trainer ke kitne Personal Training (PT) sessions bache hain aur kitna payout banta hai, iska koi clean record nahi.
6. **Inactive Members Churn:** Jo member 10–15 din gym nahi aata, woh agle mahine renew nahi karta — owner ko tab pata chalta hai jab woh chhod chuka hota hai.

---

## 3. Core Features (Designed for "Instant Buy")

### Phase 1: MVP — Daily Headache Killer (P0)

#### 3.1 1-Click Member Onboarding & Digital ID
- Fast member registration (Name, Phone, Photo, Gender, DOB, Emergency Contact).
- Auto-generated **QR Code / Digital Member Pass** (WhatsApp par shareable).
- Instant plan assignment with start date, auto-calculated expiry date, aur discount/admission fee support.

#### 3.2 Smart Check-In & Expired Alert (Anti-Leakage)
- **QR Scan / Phone Number Check-In** reception screen par.
- Instant visual + sound feedback:
  - **Green:** Active member (remaining days dikhao).
  - **Yellow:** Expiring in ≤ 3 days (receptionist turant remind kar sake).
  - **Red:** Expired / Frozen / Pending Dues (entry block / alert).

#### 3.3 Renewal & Dues Command Center
- Dedicated tabs: **Expiring Today**, **Expiring in 7 Days**, **Expired (Overdue)**, **Pending Balance**.
- **1-Click WhatsApp Reminder** pre-filled message + UPI payment link ke saath.
- Partial payment / Installment support (e.g. ₹5,000 plan mein ₹3,000 aaj aur ₹2,000 next week).

#### 3.4 Membership Plans & Freeze/Pause
- Custom plans: Monthly, Quarterly, Half-Yearly, Annual, Couple, Student, Day-Pass.
- **Membership Freeze:** Member 15 din bahar ja raha hai to plan pause karo aur expiry automatically extend ho jaye.

#### 3.5 Owner Revenue & Expense Dashboard
- Real-time metrics: **Today's Collection**, **Monthly Revenue**, **Active vs Expired Members**, **Pending Dues**.
- **Payment Mode Split:** Cash vs UPI vs Card (staff fraud/mismatch rokne ke liye).
- Basic Gym Expenses tracker (Rent, Electricity, Maintenance, Staff Salary) → Net Profit visibility.

---

### Phase 2: Automation & Retention Boosters (P1)

#### 3.6 Automated WhatsApp Notifications
- Payment karte hi **Auto PDF Receipt** member ke WhatsApp par.
- Expiry se 3 din pehle, expiry wale din, aur expiry ke 3 din baad **auto reminder**.
- **Absentee Alert ("We Miss You"):** Agar member 7+ din check-in nahi karta, to owner ko alert aur member ko automated check-in message.
- Birthday wishes & festival offers broadcast.

#### 3.7 Lead & Free-Trial CRM
- Walk-in / Instagram / Phone enquiries capture karo (`New` → `Trial Booked` → `Follow-up` → `Converted` / `Lost`).
- Today's Follow-ups list taaki koi bhi lead miss na ho.

#### 3.8 Personal Training (PT) & Trainer Commission
- Trainer profiles & assigned members.
- Session-based tracking (e.g. 12 PT sessions — har session check-in par count kam ho).
- Auto-calculated **Trainer Commission / Payout** report month-end par.

#### 3.9 Workout & Diet Plan Templates
- Trainers ready-made workout/diet templates assign kar sakein aur member ko WhatsApp/PDF par bhej sakein.

---

### Phase 3: Scale & Ecosystem (P2)

#### 3.10 Role-Based Staff Access (Anti-Theft / Privacy)
- **Owner:** Full access (revenue, profit, delete/edit logs, staff management).
- **Receptionist / Manager:** Sirf check-in, new admission, fee collection (old payments delete nahi kar sakta, total profit nahi dekh sakta).
- **Trainer:** Sirf apne assigned PT members, workout/diet plans, aur attendance.

#### 3.11 Supplement & POS Billing
- Protein tubs, shakers, energy drinks, water bottles, aur locker rent ki inventory + quick billing.

#### 3.12 Multi-Branch & Hardware Sync
- Ek hi owner login se multiple gym branches switch aur compare karna.
- Biometric / RFID / Turnstile gate integration.

---

## 4. Multi-Tenant SaaS Architecture & Performance
Product ek **fast, multi-tenant SaaS** hoga jahan har gym (aur uski branches) ek isolated **Tenant** hogi:

### 4.1 Tenant Isolation & Onboarding
- **60-Second Self-Serve Onboarding:** Naya gym owner signup kare → Gym Name, City, Logo daale → turant apna workspace ready.
- **Row-Level Tenant Isolation:** Har core table (`members`, `plans`, `payments`, `attendance`, `leads`, `users`) mein `tenant_id` (indexed) hoga, aur har API request JWT token ke `tenant_id` se strictly scoped hogi — zero cross-tenant data leak.
- **Subdomain / Workspace Routing:** `app.gymms.in` (JWT-scoped) ya `ironfit.gymms.in` (subdomain-based tenant resolution).
- **Multi-Branch Support:** Ek `tenant` ke andar multiple `branch_id` ho sakte hain taaki multi-branch chains ek hi login se manage ho sakein.

### 4.2 SaaS Owner (Super Admin) & Subscription Billing
- **SaaS Plans:** Free Trial (14 days) → Starter (Single Gym) → Pro (WhatsApp Automation + PT) → Enterprise (Multi-Branch).
- **Super Admin Panel:** Active gyms count, MRR/ARR, trial expiry tracking, aur feature flags (per-tenant module enable/disable).

### 4.3 Speed & Performance Targets
- **Sub-100ms Check-In & Search:** `tenant_id` + `phone` / `qr_code` par composite DB indexes + React Query optimistic caching.
- **Zero-Lag UI:** Code-split routes, instant search/filter, aur lightweight shadcn/ui components.

---

## 5. Technical Architecture (Current Stack)
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 + shadcn/ui
- **Routing:** `react-router-dom` (Sidebar-based Dashboard + Auth routes)
- **Server State & Caching:** TanStack React Query (`@tanstack/react-query`)
- **Forms & Validation:** React Final Form (`react-final-form` + `final-form`)
- **Theme:** Light & Dark Mode (`ThemeProvider`)
- **Backend:** Node.js + Express + TypeScript (Modular Routes/Controllers/Services, JWT Auth, Tenant-Scoped Middleware)
- **Database & ORM:** PostgreSQL + Prisma ORM (Type-safe queries, easy migrations, indexed `tenant_id` row-level multi-tenancy)

---

## 6. Success Metrics (Why Owners Will Buy Immediately)
1. **Zero Fee Leakage:** Expired members ko reception par turant pakadna.
2. **20–30% Higher Renewals:** Timely automated reminders aur absent-member tracking se.
3. **5-Second Billing:** Register/Excel se 10x fast admission aur receipt generation.
4. **Peace of Mind:** Owner gym mein na ho tab bhi phone par live Cash/UPI collection dekh sake.
