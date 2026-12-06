// Battle uchun boshlang'ich savollar. Ishga tushirish: npm run seed:battle
// Eski savollarni o'chirib qayta yozish: npm run seed:battle -- --reset
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const BattleQuestion = require('../models/BattleQuestion');

const q = (direction, text, options, correctIndex, difficulty = 'easy', code = '') => ({
  direction,
  text,
  options,
  correctIndex,
  difficulty,
  code,
});

const QUESTIONS = [
  // ---------------- Matematika ----------------
  q('math', '12 × 8 = ?', ['86', '96', '108', '94'], 1),
  q('math', '144 sonining kvadrat ildizi nechaga teng?', ['14', '11', '12', '16'], 2),
  q('math', 'Tenglamani yeching: 3x + 5 = 20', ['x = 5', 'x = 4', 'x = 6', 'x = 15'], 0),
  q('math', '80 ning 25% i nechaga teng?', ['25', '16', '40', '20'], 3),
  q('math', 'Uchburchak ichki burchaklarining yig‘indisi necha gradus?', ['360°', '180°', '90°', '270°'], 1),
  q('math', '2⁵ = ?', ['32', '25', '10', '64'], 0),
  q('math', 'Kvadratning tomoni 7 sm. Uning yuzi qancha?', ['28 sm²', '14 sm²', '49 sm²', '56 sm²'], 2),
  q('math', '0,5 + 1/4 = ?', ['0,6', '0,75', '1,5', '0,25'], 1),
  q('math', '(−3) × (−4) = ?', ['−12', '7', '−7', '12'], 3),
  q('math', 'Aylana uzunligining formulasi qaysi?', ['πr²', '2πr', '2r', 'πd²'], 1, 'medium'),
  q('math', '15 va 20 sonlarining EKUKi nechaga teng?', ['30', '5', '60', '300'], 2, 'medium'),

  // ---------------- Rus tili ----------------
  q('russian', '“Kitob” so‘zi rus tilida qanday?', ['ручка', 'книга', 'стол', 'окно'], 1),
  q('russian', '“Привет” so‘zining ma’nosi nima?', ['Salom', 'Xayr', 'Rahmat', 'Kechirasiz'], 0),
  q('russian', '“Спасибо” so‘zining ma’nosi nima?', ['Iltimos', 'Ha', 'Rahmat', 'Yo‘q'], 2),
  q('russian', '“Кошка” so‘zi qaysi jinsda?', ['мужской', 'средний', 'женский'], 2),
  q('russian', '“Окно” so‘zi qaysi jinsda?', ['средний', 'мужской', 'женский'], 0),
  q('russian', '“Стол” so‘zining ko‘plik shakli qaysi?', ['столи', 'столы', 'стола', 'столов'], 1),
  q('russian', '“Qizil” rus tilida qanday?', ['синий', 'зелёный', 'жёлтый', 'красный'], 3),
  q('russian', '“Как тебя зовут?” qanday tarjima qilinadi?', ['Isming nima?', 'Qayerdansan?', 'Necha yoshdasan?', 'Qalaysan?'], 0),
  q('russian', 'Rus alifbosida nechta harf bor?', ['32', '26', '33', '35'], 2),
  q('russian', '“Мы” olmoshining ma’nosi nima?', ['Siz', 'Biz', 'Ular', 'Men'], 1),
  q('russian', 'Gapni to‘ldiring: Я иду в ___.', ['школа', 'школе', 'школой', 'школу'], 3, 'medium'),

  // ---------------- Ingliz tili ----------------
  q('english', '“Apple” so‘zining tarjimasi qaysi?', ['Nok', 'Olma', 'Uzum', 'Anor'], 1),
  q('english', '“Go” fe’lining o‘tgan zamon (Past Simple) shakli qaysi?', ['goed', 'gone', 'went', 'going'], 2),
  q('english', 'Gapni to‘ldiring: She ___ a student.', ['is', 'are', 'am', 'be'], 0),
  q('english', '“Child” so‘zining ko‘plik shakli qaysi?', ['childs', 'childes', 'children', 'childrens'], 2),
  q('english', '“Hot” so‘zining antonimi qaysi?', ['warm', 'cold', 'big', 'fast'], 1),
  q('english', 'Gapni to‘ldiring: I have ___ apple.', ['a', 'the', 'an', '—'], 2),
  q('english', '“Write” fe’lining 3-shakli (Past Participle) qaysi?', ['wrote', 'writed', 'writing', 'written'], 3),
  q('english', 'Gapni to‘ldiring: They ___ football every day.', ['play', 'plays', 'playing', 'played'], 0),
  q('english', '“Thursday” qaysi kun?', ['Seshanba', 'Chorshanba', 'Payshanba', 'Juma'], 2),
  q('english', '“Good” so‘zining qiyosiy darajasi qaysi?', ['gooder', 'better', 'best', 'more good'], 1),
  q('english', 'Gapni to‘ldiring: If I ___ rich, I would travel the world.', ['am', 'was being', 'be', 'were'], 3, 'medium'),

  // ---------------- Turk tili ----------------
  q('turkish', '“Merhaba” so‘zining ma’nosi nima?', ['Xayr', 'Salom', 'Rahmat', 'Ha'], 1),
  q('turkish', '“Teşekkür ederim” qanday tarjima qilinadi?', ['Rahmat', 'Kechirasiz', 'Iltimos', 'Xush kelibsiz'], 0),
  q('turkish', '“Kitap” so‘zining ma’nosi nima?', ['Daftar', 'Ruchka', 'Kitob', 'Stol'], 2),
  q('turkish', '“Su” so‘zining ma’nosi nima?', ['Non', 'Suv', 'Choy', 'Sut'], 1),
  q('turkish', '“Üç” qaysi son?', ['1', '2', '4', '3'], 3),
  q('turkish', '“Evet” so‘zining ma’nosi nima?', ['Ha', 'Yo‘q', 'Balki', 'Hech qachon'], 0),
  q('turkish', '“Nasılsın?” qanday tarjima qilinadi?', ['Isming nima?', 'Qayerdasan?', 'Qalaysan?', 'Necha yoshdasan?'], 2),
  q('turkish', '“Okul” so‘zining ma’nosi nima?', ['Uy', 'Maktab', 'Shahar', 'Do‘kon'], 1),
  q('turkish', '“Ben öğrenciyim” qanday tarjima qilinadi?', ['Men o‘qituvchiman', 'U o‘quvchi', 'Biz o‘quvchimiz', 'Men o‘quvchiman'], 3),
  q('turkish', '“Kırmızı” qaysi rang?', ['Qizil', 'Ko‘k', 'Yashil', 'Sariq'], 0),
  q('turkish', '“Gidiyorum” fe’li qaysi zamonda?', ['O‘tgan zamon', 'Kelasi zamon', 'Hozirgi zamon (şimdiki zaman)', 'Buyruq mayli'], 2, 'medium'),

  // ---------------- Koreys tili ----------------
  q('korean', '“안녕하세요” so‘zining ma’nosi nima?', ['Rahmat', 'Salom', 'Xayr', 'Kechirasiz'], 1),
  q('korean', '“감사합니다” qanday tarjima qilinadi?', ['Rahmat', 'Iltimos', 'Ha', 'Yo‘q'], 0),
  q('korean', '“네” so‘zining ma’nosi nima?', ['Yo‘q', 'Balki', 'Ha', 'Salom'], 2),
  q('korean', '“아니요” so‘zining ma’nosi nima?', ['Ha', 'Yo‘q', 'Rahmat', 'Xayr'], 1),
  q('korean', 'Koreys alifbosi qanday ataladi?', ['Hiragana', 'Kanji', 'Pinyin', 'Hangul (한글)'], 3),
  q('korean', '“물” so‘zining ma’nosi nima?', ['Suv', 'Non', 'Olov', 'Havo'], 0),
  q('korean', '“학생” so‘zining ma’nosi nima?', ['O‘qituvchi', 'Maktab', 'O‘quvchi', 'Kitob'], 2),
  q('korean', '“셋” qaysi son?', ['1', '3', '2', '4'], 1),
  q('korean', '“사랑해요” qanday tarjima qilinadi?', ['Kechirasiz', 'Xayr', 'Rahmat', 'Seni sevaman'], 3),
  q('korean', '“ㄱ” harfi qaysi tovushni bildiradi?', ['g / k', 'n', 'm', 's'], 0, 'medium'),
  q('korean', '“학교” so‘zining ma’nosi nima?', ['Uy', 'Maktab', 'Kasalxona', 'Do‘kon'], 1),

  // ---------------- IT ----------------
  q('it', 'Kompyuterning “miyasi” deb qaysi qurilma ataladi?', ['Monitor', 'Protsessor (CPU)', 'Klaviatura', 'Printer'], 1),
  q('it', '1 bayt necha bitga teng?', ['4', '16', '8', '10'], 2),
  q('it', 'Qaysi biri operatsion tizim?', ['Windows', 'Google', 'Word', 'Chrome'], 0),
  q('it', 'Veb-sahifalarni yaratishda asosiy belgilash tili qaysi?', ['Python', 'HTML', 'Excel', 'SQL'], 1),
  q('it', 'RAM nima?', ['Doimiy xotira', 'Tezkor (operativ) xotira', 'Videokarta', 'Quvvat bloki'], 1),
  q('it', 'Qaysi biri dasturlash tili?', ['Photoshop', 'Telegram', 'Python', 'Windows'], 2),
  q('it', 'Matnni nusxalash uchun klaviatura yorlig‘i qaysi?', ['Ctrl + V', 'Ctrl + X', 'Ctrl + Z', 'Ctrl + C'], 3),
  q('it', 'Ikkilik (binar) sanoq sistemasida qaysi raqamlar ishlatiladi?', ['0 va 1', '1 va 2', '0 dan 9 gacha', 'A dan F gacha'], 0),
  q('it', 'URL nima?', ['Kompyuter turi', 'Internetdagi manzil', 'Fayl formati', 'Antivirus'], 1),
  q('it', 'Ikkilik sistemadagi 101 soni o‘nlik sistemada nechaga teng?', ['3', '5', '101', '6'], 1, 'medium'),
  q('it', 'Qaysi qurilma faqat ma’lumot kiritish uchun ishlatiladi?', ['Monitor', 'Karnay', 'Printer', 'Sichqoncha'], 3),
];

const run = async () => {
  try {
    await connectDB();
    if (process.argv.includes('--reset')) {
      await BattleQuestion.deleteMany({});
      console.log("Eski savollar o'chirildi");
    }
    let added = 0;
    for (const item of QUESTIONS) {
      const exists = await BattleQuestion.findOne({ direction: item.direction, text: item.text });
      if (!exists) {
        await BattleQuestion.create(item);
        added += 1;
      }
    }
    const counts = await BattleQuestion.aggregate([{ $group: { _id: '$direction', count: { $sum: 1 } } }]);
    console.log(`${added} ta yangi savol qo'shildi.`, counts);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seed xatosi:', err.message);
    process.exit(1);
  }
};

if (require.main === module) run();

module.exports = { QUESTIONS };
