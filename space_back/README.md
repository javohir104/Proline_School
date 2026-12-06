# ProLine Space LMS Backend

ProLine Space LMS platformining to'liq backend qismi.

## Texnologiyalar

- Node.js
- Express.js
- MongoDB Atlas / Mongoose
- JWT (jsonwebtoken)
- bcryptjs
- dotenv
- cors
- express-validator
- helmet
- express-mongo-sanitize
- xss-clean
- morgan

## Papka Tashqlanishi

```
backend/
├── src/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── courseController.js
│   │   ├── lessonController.js
│   │   ├── testController.js
│   │   ├── resultController.js
│   │   ├── coinController.js
│   │   ├── shopController.js
│   │   ├── leaderboardController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── validate.js
│   │   └── error.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Course.js
│   │   ├── Lesson.js
│   │   ├── Test.js
│   │   ├── Question.js
│   │   ├── TestResult.js
│   │   ├── CoinTransaction.js
│   │   ├── ShopProduct.js
│   │   ├── Purchase.js
│   │   └── DailyTask.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── courses.js
│   │   ├── lessons.js
│   │   ├── tests.js
│   │   ├── results.js
│   │   ├── coins.js
│   │   ├── shop.js
│   │   ├── leaderboard.js
│   │   └── admin.js
│   ├── services/
│   │   └── index.js
│   ├── utils/
│   │   ├── AppError.js
│   │   ├── asyncHandler.js
│   │   └── index.js
│   ├── scripts/
│   │   └── seedAdmin.js
│   ├── app.js
│   └── server.js
├── .env
├── .env.example
├── package.json
└── README.md
```

## O'rnatish

1. Repo'ni klonlang yoki yuklab oling.
2. `backend` papkasiga o'ting:
   ```bash
   cd backend
   ```
3. Dependencies o'rnating:
   ```bash
   npm install
   ```
4. `.env.example` ni nusxalab `.env` ga o'tkiring va o'zgartiring:
   ```bash
   copy .env.example .env
   ```
5. `.env` faylida `MONGODB_URI` va `JWT_SECRET` ni to'ldiring.

## Ishga Tushirish

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

Server `http://localhost:3000` da ishga tushadi.

## Admin Yaratish

Admin akkauntini yaratish uchun:

```bash
npm run seed:admin
```

Standart admin ma'lumotlari:
- Email: `admin@proline.space`
- Parol: `Admin123!`

## API Endpoints

### Auth
| Method | Endpoint | Tavsif | Huquq |
|--------|----------|--------|-------|
| POST | `/api/auth/register` | Ro'yxatdan o'tish | - |
| POST | `/api/auth/login` | Tizimga kirish | - |
| GET | `/api/auth/me` | Profil | Auth |
| PUT | `/api/auth/change-password` | Parolni o'zgartirish | Auth |

### Users
| Method | Endpoint | Tavsif | Huquq |
|--------|----------|--------|-------|
| GET | `/api/users/me` | Profil | Auth |
| PUT | `/api/users/me` | Profilni yangilash | Auth |
| GET | `/api/users/` | Barcha foydalanuvchilar | Admin |
| PUT | `/api/users/:id/block` | Bloklash/blokdan chiqarish | Admin |
| PUT | `/api/users/:id/role` | Rolni o'zgartirish | Admin |

### Courses
| Method | Endpoint | Tavsif | Huquq |
|--------|----------|--------|-------|
| POST | `/api/courses/` | Kurs yaratish | Auth |
| GET | `/api/courses/` | Barcha kurslar | - |
| GET | `/api/courses/:id` | Kurs tafsilotlari | - |
| PUT | `/api/courses/:id` | Kursni yangilash | Auth/Admin |
| DELETE | `/api/courses/:id` | Kursni o'chirish | Auth/Admin |

### Tests
| Method | Endpoint | Tavsif | Huquq |
|--------|----------|--------|-------|
| POST | `/api/tests/` | Test yaratish | Auth/Admin |
| GET | `/api/tests/` | Barcha testlar | - |
| GET | `/api/tests/:id` | Test tafsilotlari | - |
| PUT | `/api/tests/:id` | Testni yangilash | Admin |
| DELETE | `/api/tests/:id` | Testni o'chirish | Admin |
| POST | `/api/tests/:testId/questions` | Savol qo'shish | Admin |
| GET | `/api/tests/:testId/questions` | Savollar ro'yxati | - |
| PUT | `/api/tests/:testId/questions/:questionId` | Savolni yangilash | Admin |
| DELETE | `/api/tests/:testId/questions/:questionId` | Savolni o'chirish | Admin |

### Results
| Method | Endpoint | Tavsif | Huquq |
|--------|----------|--------|-------|
| POST | `/api/results/:testId/submit` | Testni yechish | Auth |
| GET | `/api/results/history` | Test tarixi | Auth |
| GET | `/api/results/:id` | Natija tafsiloti | Auth |
| GET | `/api/results/` | Barcha natijalar | Admin |

### Coins
| Method | Endpoint | Tavsif | Huquq |
|--------|----------|--------|-------|
| GET | `/api/coins/balance` | Balans | Auth |
| GET | `/api/coins/transactions` | Tranzaksiya tarixi | Auth |
| POST | `/api/coins/add` | Coin qo'shish | Auth |
| POST | `/api/coins/subtract` | Coin ayirish | Auth |

### Shop
| Method | Endpoint | Tavsif | Huquq |
|--------|----------|--------|-------|
| GET | `/api/shop/` | Mahsulotlar | - |
| POST | `/api/shop/` | Mahsulot qo'shish | Admin |
| PUT | `/api/shop/:id` | Mahsulotni yangilash | Admin |
| DELETE | `/api/shop/:id` | Mahsulotni o'chirish | Admin |
| POST | `/api/shop/purchase/:productId` | Xarid qilish | Auth |
| GET | `/api/shop/purchases` | Xarid tarixi | Auth |

### Leaderboard
| Method | Endpoint | Tavsif | Huquq |
|--------|----------|--------|-------|
| GET | `/api/leaderboard/` | Reyting ro'yxati | - |

### Admin
| Method | Endpoint | Tavsif | Huquq |
|--------|----------|--------|-------|
| GET | `/api/admin/dashboard-stats` | Dashboard statistikasi | Admin |
| ... | ... | Barcha admin emd | Admin |

## Models

### User
- name, email, password, role (user/admin), isBlocked, coinBalance, avatar, language, refreshToken

### Course
- title, slug, description, language (English/Russian/Korean/Turkish/Programming), level, image, lessons[], price, isPublished, teacher

### Lesson
- title, course, content, videoUrl, order

### Test
- title, description, course, lesson, timer, passingScore, coinReward, maxAttempts, isPublished, questionsCount

### Question
- test, text, options[{text, isCorrect}], order, points

### TestResult
- user, test, score, totalQuestions, correctAnswers, passed, timeSpent, coinReward, answers[]

### CoinTransaction
- user, type (earn/spend), amount, description, reference, balanceAfter

### ShopProduct
- name, description, price, image, category, stock, isActive

### Purchase
- user, product, price, status

### DailyTask
- user, date, type, completed, coinReward

## Xavfsizlik

- JWT authentication middleware
- Admin role middleware
- express-validator validation
- Helmet HTTP headers
- Rate limiting (tavsiya etiladi: express-rate-limit)
- MongoDB injection himoyasi (express-mongo-sanitize)
- XSS himoyasi (xss-clean)
- Atomik coin operatsiyalari (MongoDB sessions/transactions)
- Parollar bcryptjs orqali hashed saqlanadi

## Environment Variables

| O'zgaruvchi | Tavsif | Misol |
|------------|--------|-------|
| PORT | Server porti | 3000 |
| NODE_ENV | Muhit | development |
| MONGODB_URI | MongoDB ulanish uri | mongodb+srv://... |
| JWT_SECRET | JWT kalit | random_secret |
| JWT_EXPIRES_IN | Token muddati | 7d |
| CLIENT_URL | Frontend url | http://localhost:5173 |

## Litsenziya

ISC
