# Industry Hub — sanoat uchun yagona mobil platforma

**Industry Hub** ishlab chiqaruvchilar, yetkazib beruvchilar, xaridorlar, logistika kompaniyalari va mutaxassislarni bitta ilovada bog'laydi. Ilovada xomashyo topish, mahsulot sotish, chiqindini qayta ishlovchilarga berish, ishchi topish, yuk tashishni tashkil qilish, omborni yuritish va AI orqali mos hamkor topish mumkin. Interfeys 3 tilda: o'zbek, ingliz va rus.

- **Turi:** mobil ilova (PWA). Telefonda brauzer orqali ochiladi va "Bosh ekranga qo'shish" orqali oddiy ilovadek o'rnatiladi. Offline kesh va ilova ikonkasi bor.
- **Sohalar:** to'qimachilik, metallurgiya, qurilish, oziq-ovqat, kimyo, plastik, yog'och, elektronika, avtomobil, qishloq xo'jaligi, energetika.

## 🚀 Ishga tushirish

- **GitHub Pages:** Settings → Pages → Branch: `main` / root. Ilova `https://<username>.github.io/<repo>/` manzilida ochiladi.
- **Lokal:** `python3 -m http.server` buyrug'ini ishga tushirib, `http://localhost:8000` manzilini oching.

## 🎯 Demo akkauntlar (parol: `demo123`)

| Kompaniya | Soha / tur | Email |
|---|---|---|
| Namangan Textile | To'qimachilik, ishlab chiqaruvchi | aziz@demo.uz |
| Uzmetkombinat Trade | Metall, yetkazib beruvchi | dilnoza@demo.uz |
| Tashkent Build Group | Qurilish, xaridor | rustam@demo.uz |
| EcoPlast Recycling | Plastik, qayta ishlovchi | sardor@demo.uz |
| Silk Road Logistics | Logistika | malika@demo.uz |
| Fergana Chem | Kimyo, ishlab chiqaruvchi | bekzod@demo.uz |

## ✅ Texnik topshiriq bo'yicha bajarilganlar

| TZ | Qayerda | Nima ishlaydi |
|---|---|---|
| A. Ro'yxatdan o'tish | Kirish, Profil, Kompaniya | Akkaunt yaratish, kirish va chiqish (parol SHA-256 + salt bilan), foydalanuvchi va kompaniya profili, STIR (9 raqam, dublikat tekshiruvi) |
| B. Mahsulotlar bozori | Mahsulotlar | E'lon joylash (rasm, tavsif, narx, miqdor, minimal buyurtma), qidiruv, soha bo'yicha filtr, saralash, sotuvchiga yozish |
| C. Xomashyo bozori | Xomashyo | Sotish va sotib olish, nav/sifat, **narxlarni solishtirish** (eng arzon, o'rtacha va eng qimmat narx, tejash foizi), "Eng yaxshi narx" belgisi |
| D. Hamkor topish | Hamkor topish | Soha, tur va mahsulot bo'yicha qidiruv, kompaniya sahifasi, hamkorlik so'rovi (qabul qilish/rad etish), kontaktlar faqat hamkorlarga ochiladi |
| E. Chiqindilar birjasi | Chiqindilar birjasi | Keraksiz materialni joylash (bepul yoki pullik, holati), "Olib ketishni so'rash" |
| F. Ish va mutaxassislar | Ish va mutaxassislar | Vakansiya joylash, mutaxassis profili, "Ariza yuborish" va "Ishga taklif qilish" |
| G. Logistika | Logistika | Transport taklifi va yuk uchun so'rov (transport turi, yo'nalish, sig'im, narx), transport buyurtma qilish yoki taklif qilish |
| H. Ombor | Ombor | Tovar va xomashyo qoldig'i, kirim/chiqim (qoldiqdan ko'p chiqim bloklanadi), harakatlar tarixi, kam qolgan tovar haqida ogohlantirish, yetkazib beruvchi topishga o'tish |
| I. AI tavsiyalar | AI tavsiyalar | Moslashtirish algoritmi: yetkazib beruvchilar, xaridorlar, hamkorlar, qayta ishlatiladigan chiqindilar, mutaxassislar va logistika. Har biri uchun moslik foizi va sababi ko'rsatiladi |
| Bosh panel | Bosh sahifa | 10 bo'lim, ogohlantirishlar, "Siz uchun tavsiyalar" |
| Xabarlar | Xabarlar | Chat, e'longa havola, o'qilmagan xabarlar hisoblagichi, ikki oyna o'rtasida jonli yangilanish |

**AI tavsiyalar qanday ishlaydi:** algoritm kompaniya profilidagi "Nima kerak" va "Nima ishlab chiqaradi" maydonlarini barcha e'lonlar va kompaniyalar bilan kalit so'zlar bo'yicha solishtiradi. So'ng soha mosligini, kompaniya turlari bir-birini to'ldirishini (ishlab chiqaruvchi ↔ yetkazib beruvchi/logistika/qayta ishlovchi), shahar va davlatni hamda STIR tasdiqlanganini hisobga oladi. Natijada har bir tavsiyaga ball beriladi va sababi ko'rsatiladi, masalan "ehtiyojingizga mos: rebar, cement". Keyingi bosqichda bu algoritmni LLM yoki embedding asosidagi model bilan almashtirish mumkin.

## 🏗 Tuzilma

```
index.html     ilova qobig'i, PWA meta
style.css      mobil dizayn (sanoat palitrasi: po'lat ko'k + amber)
i18n.js        3 tildagi lug'at
db.js          ma'lumotlar qatlami: CRUD, auth, sessiya, demo ma'lumotlar
app.js         router, formalar, 10 modul, AI moslashtirish
manifest.json  PWA manifest, sw.js offline kesh, icon-*.png
```

Ma'lumotlar hozir qurilmaning `localStorage`'ida saqlanadi (jadvallar: users, companies, products, materials, waste, jobs, specialists, logistics, stock, moves, requests, convos, messages). `DB.all/get/insert/update/remove` API'si server bazasiga mos yozilgan, shuning uchun keyingi bosqichda Supabase/PostgreSQL'ga UI'ni o'zgartirmasdan ko'chirish mumkin.

## 🧪 Test

Asosiy yo'llar Playwright bilan mobil ekranda (390×844) avtomatik tekshirildi: demo kirish, 10 bo'lim, e'lon joylash va validatsiya, rasm yuklash, narxlarni solishtirish, chiqindi so'rovi orqali chat, logistika so'rovi, vakansiya, ombor kirim/chiqimi va kam qoldiq ogohlantirishi, AI tavsiyalar, hamkorlik so'rovi, global qidiruv, 3 til, yangi foydalanuvchi va kompaniya yaratish (STIR dublikati bloklanadi). Konsolda xato yo'q.
