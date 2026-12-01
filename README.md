# E-lom — ishchi prototip

Farg‘ona tumani uchun qora metall aylanmasini nazorat qiluvchi “E-lom” platformasining prototipi (39-sonli topshiriqlar, 2.1–2.6-bandlar).

## Ishga tushirish

```
npx --yes http-server@14.1.1 . -p 8092 -c-1
```
So‘ng brauzerda: http://localhost:8092

## Kabinetlar (yuqori o‘ngdagi “Kabinet” tanlovi)

- **Tuman hokimligi** — monitoring, aktlar, ombor, jo‘natmalar, reyestr (arizalarni tasdiqlash), ogohlantirishlar.
- **Lom qabul punkti** — elektron qabul akti (avtomatik tekshiruv bilan), ombor, yo‘l varaqasi.
- **Qayta ishlovchi korxona** — kelgan jo‘natmani qabul qilish va og‘irlikni tasdiqlash.

## Namoyish ssenariysi

1. Kabinet → “Lom qabul punkti”. Manba sifatida “Kommunal tarmoq” tanlang, hujjat kiritmang → akt **bloklanadi**.
2. Manba “Maishiy chiqindi” → akt qabul qilinadi, raqam beriladi.
3. “Jo‘natmalar” → yo‘l varaqasi yarating.
4. Kabinet → “Qayta ishlovchi korxona” → jo‘natmani tasdiqlang (og‘irlikni kamroq kiritsangiz — tafovut signali).
5. Kabinet → “Tuman hokimligi” → “Ogohlantirishlar” va “Monitoring”.

Ma’lumotlar namunaviy, faqat brauzerda (localStorage) saqlanadi. “Demo ma’lumotlarni tiklash” tugmasi boshlang‘ich holatga qaytaradi.

## Fayllar

- `index.html`, `css/style.css`, `js/app.js`, `js/data.js` — prototip
- `TEXNIK-TOPSHIRIQ.md` — 2.2-band bo‘yicha texnik topshiriq loyihasi
