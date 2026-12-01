/* E-lom — ma'lumotnomalar va demo ma'lumotlar generatori */
window.ELOM_REF = {
  // Qora metall lomi toifalari (GOST 2787-75 asosida, TZ bosqichida aniqlashtiriladi)
  toifalar: [
    { kod: '3A',  nomi: 'Og‘ir po‘lat lom (≥6 mm)',      narx: 3200 },
    { kod: '5A',  nomi: 'Aralash po‘lat lom',             narx: 2900 },
    { kod: '12A', nomi: 'Yengil po‘lat lom (<6 mm)',      narx: 2500 },
    { kod: '17A', nomi: 'Cho‘yan lom',                    narx: 2700 },
    { kod: '22A', nomi: 'Po‘lat qirindi (struzhka)',       narx: 2000 }
  ],
  // Kelib chiqish manbalari. "nazorat: true" — maxsus hujjat talab qilinadi
  manbalar: [
    { kod: 'maishiy',   nomi: 'Maishiy chiqindi (eski jihoz, buyumlar)' },
    { kod: 'qurilish',  nomi: 'Qurilish / buzish ishlari' },
    { kod: 'avto',      nomi: 'Avtotransport vositasi (utilizatsiya)' },
    { kod: 'korxona',   nomi: 'Korxona ishlab chiqarish chiqindisi' },
    { kod: 'qishloq',   nomi: 'Qishloq xo‘jaligi texnikasi' },
    { kod: 'temiryol',  nomi: 'Temir yo‘l infratuzilmasi qismlari', nazorat: true },
    { kod: 'elektr',    nomi: 'Elektr tarmoqlari / tayanchlar', nazorat: true },
    { kod: 'kommunal',  nomi: 'Kommunal tarmoq (lyuk, quvur, panjara)', nazorat: true }
  ],
  mahallalar: ['Vodil', 'Chimyon', 'Avval', 'Navbahor', 'Do‘stlik', 'Yangiobod', 'Bog‘ishamol', 'Mustaqillik', 'Tinchlik', 'Guliston'],
  limitJismoniyOylik: 1000,  // kg — jismoniy shaxs uchun oylik me'yor (demo qiymat)
  balansTafovut: 3           // % — jo'natma va qabul og'irligi farqi chegarasi
};

window.ELOM_SEED = function () {
  let s = 20261213;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const R = window.ELOM_REF;
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const daysAgo = d => new Date(today.getTime() - d * 864e5).toISOString();

  const subyektlar = [
    { id: 'P-001', turi: 'punkt', shaxs: 'yuridik', nomi: '“Vodil Metall Servis” MChJ', stir: '309871234', mahalla: 'Vodil', manzil: 'Vodil q., Markaziy ko‘ch.', telefon: '+998 90 111 22 33', tarozi: 'TV-60, sertifikat №1187', holat: 'faol', sana: daysAgo(120) },
    { id: 'P-002', turi: 'punkt', shaxs: 'yuridik', nomi: '“Chimyon Lom” MChJ', stir: '310245678', mahalla: 'Chimyon', manzil: 'Chimyon q., Sanoat hududi', telefon: '+998 91 222 33 44', tarozi: 'TV-30, sertifikat №2034', holat: 'faol', sana: daysAgo(110) },
    { id: 'P-003', turi: 'punkt', shaxs: 'yakka', nomi: 'YaTT Karimov A.', stir: '512398765', mahalla: 'Avval', manzil: 'Avval q., 14-uy', telefon: '+998 93 333 44 55', tarozi: 'TV-10, sertifikat №0451', holat: 'faol', sana: daysAgo(95) },
    { id: 'P-004', turi: 'punkt', shaxs: 'yuridik', nomi: '“Yangiobod Resurs” MChJ', stir: '311009988', mahalla: 'Yangiobod', manzil: 'Yangiobod MFY', telefon: '+998 94 444 55 66', tarozi: 'TV-30, sertifikat №3310', holat: 'kutilmoqda', sana: daysAgo(3) },
    { id: 'Z-001', turi: 'zavod', shaxs: 'yuridik', nomi: '“O‘zbekiston metallurgiya kombinati” AJ', stir: '200000001', mahalla: '—', manzil: 'Bekobod sh.', telefon: '+998 70 000 00 00', tarozi: 'Avtotarozi 100 t', holat: 'faol', sana: daysAgo(130) },
    { id: 'Z-002', turi: 'zavod', shaxs: 'yuridik', nomi: '“Farg‘ona Metall Prokat” MChJ', stir: '305556677', mahalla: '—', manzil: 'Farg‘ona sh., Sanoat zonasi', telefon: '+998 73 000 00 00', tarozi: 'Avtotarozi 60 t', holat: 'faol', sana: daysAgo(125) }
  ];

  const fam = ['Abdullayev', 'Karimov', 'Rahimov', 'Tursunov', 'Yo‘ldoshev', 'Qodirov', 'Ergashev', 'Nazarov', 'Sobirov', 'Mirzayev', 'Xolmatov', 'Ismoilov', 'Usmonov', 'Haydarov', 'Jo‘rayev'];
  const ism = ['Jasur', 'Sherzod', 'Bekzod', 'Anvar', 'Otabek', 'Ulug‘bek', 'Doston', 'Sardor', 'Akmal', 'Rustam', 'Farrux', 'Ilhom'];
  const ismlar = [];
  for (let i = 0; i < 40; i++) ismlar.push(pick(fam) + ' ' + pick(ism));
  ismlar.forEach((fio, i) => subyektlar.push({
    id: 'T-' + String(i + 1).padStart(3, '0'), turi: 'topshiruvchi', shaxs: 'jismoniy', nomi: fio,
    stir: String(30101900000000 + Math.floor(rnd() * 9e8)), mahalla: pick(R.mahallalar), manzil: '', telefon: '+998 9' + Math.floor(rnd() * 9) + ' ' + Math.floor(100 + rnd() * 899) + ' ' + Math.floor(10 + rnd() * 89) + ' ' + Math.floor(10 + rnd() * 89), holat: 'faol', sana: daysAgo(100 - i)
  }));
  subyektlar.push({ id: 'T-101', turi: 'topshiruvchi', shaxs: 'yuridik', nomi: '“Farg‘ona Qurilish Invest” MChJ', stir: '307778899', mahalla: 'Mustaqillik', manzil: '', telefon: '+998 90 777 88 99', holat: 'faol', sana: daysAgo(90) });
  subyektlar.push({ id: 'T-102', turi: 'topshiruvchi', shaxs: 'yuridik', nomi: '“Vodil Agroservis” MChJ', stir: '306665544', mahalla: 'Vodil', manzil: '', telefon: '+998 91 666 55 44', holat: 'faol', sana: daysAgo(88) });

  const punktlar = subyektlar.filter(x => x.turi === 'punkt' && x.holat === 'faol');
  const topsh = subyektlar.filter(x => x.turi === 'topshiruvchi');
  const aktlar = [];
  let n = 1;
  for (let d = 59; d >= 0; d--) {
    const cnt = 2 + Math.floor(rnd() * 5);
    for (let k = 0; k < cnt; k++) {
      const t = pick(topsh);
      const tf = t.shaxs === 'yuridik' ? pick(R.toifalar.slice(0, 3)) : pick(R.toifalar);
      let manba = t.shaxs === 'yuridik' ? pick(['qurilish', 'korxona', 'qishloq']) : pick(['maishiy', 'maishiy', 'avto', 'qishloq', 'qurilish']);
      let hujjat = '';
      if (rnd() < 0.04) { manba = pick(['temiryol', 'elektr', 'kommunal']); hujjat = rnd() < 0.5 ? 'Hisobdan chiqarish dalolatnomasi №' + Math.floor(rnd() * 900 + 100) : ''; }
      const netto = t.shaxs === 'yuridik' ? Math.round(800 + rnd() * 4000) : Math.round(20 + rnd() * 180);
      const narx = tf.narx + Math.round((rnd() - 0.5) * 200);
      const dt = new Date(today.getTime() - d * 864e5); dt.setHours(8 + Math.floor(rnd() * 9), Math.floor(rnd() * 60));
      aktlar.push({
        id: 'EL-' + dt.getFullYear() + '-' + String(n++).padStart(6, '0'),
        sana: dt.toISOString(), punktId: pick(punktlar).id, topshiruvchiId: t.id,
        toifa: tf.kod, manba, hujjat, brutto: netto + Math.round(rnd() * 15), netto, narx, summa: netto * narx,
        tolov: rnd() < 0.04 ? 'naqd' : (t.shaxs === 'yuridik' ? 'bank' : 'karta'),
        avto: t.shaxs === 'yuridik' ? '40 ' + String.fromCharCode(65 + Math.floor(rnd() * 26)) + ' ' + Math.floor(100 + rnd() * 899) + ' ' + 'AB' : '',
        foto: rnd() > 0.03, holat: 'qabul'
      });
    }
  }
  // Ombordan jo'natmalar: har 7 kunda, omborda eng ko'p to'plangan toifadan ~70%
  const jonatmalar = [];
  let j = 1;
  for (let d = 52; d >= 2; d -= 7) {
    const chegara = today.getTime() - d * 864e5;
    punktlar.forEach(p => {
      const zaxira = {};
      aktlar.filter(a => a.punktId === p.id && new Date(a.sana).getTime() <= chegara).forEach(a => zaxira[a.toifa] = (zaxira[a.toifa] || 0) + a.netto);
      jonatmalar.filter(x => x.punktId === p.id).forEach(x => zaxira[x.toifa] -= x.kg);
      const top = Object.entries(zaxira).sort((a, b) => b[1] - a[1])[0];
      if (!top || top[1] < 1500) return;
      const kg = Math.round(top[1] * (0.6 + rnd() * 0.2));
      const zavod = rnd() < 0.6 ? 'Z-001' : 'Z-002';
      const yetibKeldi = d > 3;
      let qabulKg = yetibKeldi ? Math.round(kg * (1 - rnd() * 0.02)) : null;
      if (yetibKeldi && rnd() < 0.08) qabulKg = Math.round(kg * 0.93); // tafovut
      jonatmalar.push({
        id: 'JN-' + String(j++).padStart(5, '0'), sana: daysAgo(d), punktId: p.id, zavodId: zavod,
        toifa: top[0], kg, avto: '40 ' + Math.floor(100 + rnd() * 899) + ' ' + pick(['KAA', 'LBA', 'MCA']),
        haydovchi: pick(['Aliyev R.', 'Hasanov D.', 'Komilov N.', 'Usmonov F.']),
        holat: yetibKeldi ? 'qabul' : 'yolda', qabulKg, qabulSana: yetibKeldi ? daysAgo(d - 1) : null
      });
    });
  }
  return { subyektlar, aktlar, jonatmalar, ogohlantirishHolati: {} };
};
