# ProLine Space — Frontend

Zamonaviy LMS (Learning Management System) frontend. React.js, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, Framer Motion va Recharts asosida qurilgan.

## Texnologiyalar

- React 18 + Vite
- Tailwind CSS
- React Router DOM
- Axios (API bilan ulanish)
- Lucide React (ikonalar)
- Framer Motion (animatsiyalar)
- Recharts (diagrammlar)
- React Hot Toast (bildirishnomalar)

## Papka struktura

```
frontend/
├── src/
│   ├── assets/          # Rastr va vektor rasmlar
│   ├── components/      # Qayta ishlatiladigan komponentlar
│   │   └── ui/          # UI elementlar (Card, Avatar, Badge, Skeleton, Progress)
│   ├── pages/           # Sahifalar
│   ├── layouts/         # Joylash (AuthLayout, MainLayout, AdminLayout)
│   ├── hooks/           # Maxsus hooklar (useApi)
│   ├── context/         # Kontekstlar (AuthContext, ThemeContext)
│   ├── services/        # API xizmatlari (axios instance, barcha servislar)
│   └── utils/           # Yordamchi funksiyalar (helpers, routes)
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env
├── .env.example
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

## O‘rnatish va ishga tushirish

```bash
# frontend papkasiga kirish
cd frontend

# Dependencies o‘rnatish
npm install

# Dasturlash rejimi (dev)
npm run dev

# Production build
npm run build

# Build ni tekshirish (preview)
npm run preview
```

## Muhit o‘zgaruvchilari (`.env`)

```
VITE_API_URL=http://localhost:3000/api
```

Backend API `http://localhost:3000/api` manzilida ishlamoqchi. Axios instance `src/services/api.js` da yaratilgan va har so‘rovga JWT token (`localStorage` dan) qo‘shiladi.

## Asosiy funksionallik

Fanlar: Matematika, Rus tili, Ingliz tili, Turk tili, Koreys tili, IT.

- **Ro‘yxatdan o‘tish** — o‘quvchi o‘z fanini tanlaydi
- **Battle** (`/user/battle`) — 1 vs 1, 5 savol, har biriga 20 soniya. Tez va to‘g‘ri javob ko‘proq ball beradi
  - G‘alaba: +20 coin, +30 XP · Durang: +10 coin, +15 XP · Mag‘lubiyat: +5 XP
- **Reyting** — XP / g‘alabalar / coin bo‘yicha, yo‘nalish filtri bilan
- **Do‘kon** va **Coinlar** — battle'da yutgan coinlarni sarflash
- **Profil** — ism va kurs (yo‘nalish)ni o‘zgartirish
- **Admin** — o‘quvchilar, battle savollari (qo‘shish/tahrirlash), do‘kon, coin boshqaruvi

Kurslar (kurslarim), typing va hackathon bo‘limlari yo‘q.

### Panellar (marsit.uz kabi)

| Manzil | Kim uchun | Lokal |
|---|---|---|
| `proline.uz` | O‘quvchilar | `localhost:5173/user` |
| `core.proline.uz` | Ustozlar — o‘quvchilarga coin beradi (bir martada ≤100) | `localhost:5173/teacher` |
| `admin.proline.uz` | Admin — buyurtmalar, do‘kon, ustozlar, savollar | `localhost:5173/admin` |

Uchala subdomen ham **bitta build** (`dist/`) ga yo‘naltiriladi — sayt manzilga qarab kerakli panelni ochadi.

- **Admin akkaunti**: `space_back/.env` dagi `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Server bazaga ulanganda avtomatik yaratiladi. Parolni qayta o‘rnatish: `npm run seed:admin`.
- **Ustoz qo‘shish**: Admin panel → Ustozlar → “Ustoz qo‘shish”.
- **Do‘kon**: o‘quvchi sotib olsa coin band qilinadi va buyurtma adminga tushadi. ✓ qabul qilinsa — mahsulot beriladi, ✗ rad etilsa — coin qaytadi.
- **Bot bilan battle**: raqib bo‘lmasa mashq uchun. Mukofot kamroq va reytingga yozilmaydi.

### Logo
Instagram'dagi ProLine logosini `public/logo.png` ga qo‘ying — sayt va favicon avtomatik shuni ishlatadi.

### Battle savollari
Backend papkasida: `npm run seed:battle` — har bir fanga 11 tadan boshlang‘ich savol qo‘shadi.

## Backend ulanish

Barcha ma'lumotlar MongoDB orqali backenddan olinadi. Axios interceptor orqali JWT token har so'rovga qo'shiladi va 401 holatda avtomatik chiqish (logout) amalga oshiradi.

```js
// src/services/api.js
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
```

## Qisqa buyruqlar

| Buyruq | Maqsad |
|--------|--------|
| `npm run dev` | Dasturlash serverini ishga tushirish |
| `npm run build` | Production build |
| `npm run preview` | Build ni lokalda ko‘rish |
| `npm run lint` | ESLint tekshiruvi |

## Litsenziya

MIT

## Guruhlar, davomat, to‘lovlar — backend API shartnomasi

Jadval: `schedule: { days: [1,3,5], startTime: '14:00', endTime: '15:30' }` (1 = Du ... 7 = Ya). Sana `YYYY-MM-DD`, oy `YYYY-MM`.

**Admin**
- `POST /admin/students` `{ name, phone, email, password, direction, groupId? }` → `{ student }`
- `GET /admin/groups?direction` → `{ groups: [{ _id, name, direction, teacher:{_id,name}, schedule, price, room, startDate, studentsCount }] }`
- `GET /admin/groups/:id` → `{ group: { ..., students: [{ _id, name, email, phone, avatar }] } }`
- `POST /admin/groups`, `PUT /admin/groups/:id`, `DELETE /admin/groups/:id`
- `POST /admin/groups/:id/students` `{ studentId }`, `DELETE /admin/groups/:id/students/:studentId`
- `GET /admin/groups/:id/attendance?month` — teacher'niki bilan bir xil javob
- `GET /admin/payments?month` → `{ payments: [{ _id, student, group, amount, month, method, status, paidAt }], summary: { paidSum, count } }`
- `GET /admin/payments/debtors?month` → `{ debtors: [{ student, group, amount, paid, debt }] }`
- `POST /admin/payments` `{ student, group, month, amount, method: 'cash'|'card', note }`

**Ustoz** (admin ham kira oladi)
- `GET /teacher/groups` → faqat o‘z guruhlari
- `GET /teacher/groups/:id/attendance?month` → `{ group, students, records: [{ student, date, status }] }`
- `PUT /teacher/groups/:id/attendance` `{ date, records: [{ student, status: 'present'|'absent'|null }] }` — kelajak sana taqiqlanadi, sana guruh dars kuni bo‘lishi kerak

**O‘quvchi**
- `GET /groups/my` → `{ groups }`
- `GET /groups/:id/attendance/my?month` → `{ records: [{ date, status }] }`
- `GET /payments/my` → `{ groups: [{ group, months: [{ month, amount, paid }] }], payments }`
- `POST /payments/checkout` `{ group, month, provider: 'payme'|'click' }` → `{ url }`; qaytish manzili `/user/payments?status=success|cancel`
- Payme (Merchant API JSON-RPC) va Click (prepare/complete) callback'lari to‘lovni `paid` qiladi

## PWA, oylik to'lov, Premium (2026-12-06)

- **PWA**: `public/manifest.webmanifest`, `public/sw.js`, `public/icons/*`. Push uchun backend `.env` da `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` bo'lishi kerak. Push faqat HTTPS (yoki localhost) da ishlaydi.
  - `GET /api/push/key`, `POST /api/push/subscribe { subscription }`, `POST /api/push/unsubscribe { endpoint }`
- **Shaxsiy oylik to'lov** (har o'quvchiga alohida summa va sana — `User.billing`):
  - Admin: `GET /api/admin/billing`, `PUT /api/admin/billing/:userId { amount, nextDue: 'YYYY-MM-DD' | null }`, `POST /api/admin/payments { student, amount, method: cash|card, note }` (guruhsiz)
  - O'quvchi: `GET /api/payments/status`, `GET /api/payments/my`, `POST /api/payments/checkout { provider }` (guruhsiz)
  - To'lov kuni (09:00 dan keyin) bitta push-eslatma; to'lov kunidan keyin 2 kun o'tsa do'kon (`POST /shop/purchase`) yopiladi, to'langach ochiladi. To'liq to'langach sana keyingi oyga o'tadi.
- **Davomat coin**: ✓ qo'yilganda 1 coin (Premium — 2), har bir dars uchun bir marta, ustoz limitidan tashqari.
- **ProLine Premium** (399 coin / 30 kun, `.env`: `PREMIUM_PRICE`, `PREMIUM_DAYS`): `GET /api/premium`, `POST /api/premium/buy`, `PUT /api/premium/frame { frame }`, `GET /api/premium/stats`. Battle coin ×1.5, toj va ramka, buyurtmalar birinchi navbatda, shaxsiy statistika.
- **Login/parol**: avtomatik parol `User.plainPassword` da saqlanadi va faqat adminga ko'rinadi (eski akkauntlarda yo'q — "Yangi parol" bilan yaratiladi).
