/* E-lom platformasi — prototip (vanilla JS, localStorage) */
(function () {
  const R = window.ELOM_REF;
  const KEY = 'elom-db-v1';
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
  if (!db || !db.aktlar) db = window.ELOM_SEED();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} };
  save();

  const $ = s => document.querySelector(s);
  const view = $('#view');
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ');
  const t = kg => (kg / 1000).toLocaleString('ru-RU', { maximumFractionDigits: 1 });
  const d = iso => new Date(iso).toLocaleDateString('ru-RU');
  const dt = iso => new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const sub = id => db.subyektlar.find(s => s.id === id) || { nomi: '—' };
  const toifa = k => R.toifalar.find(x => x.kod === k) || { nomi: k };
  const manba = k => R.manbalar.find(x => x.kod === k) || { nomi: k };
  const toast = msg => { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 3200); };
  const monthKey = iso => iso.slice(0, 7);

  /* ---------- Rol / kabinet ---------- */
  let role = 'hokimlik', actor = null;
  try { role = localStorage.getItem('elom-role') || 'hokimlik'; actor = localStorage.getItem('elom-actor'); } catch (e) {}
  const urlParams = new URLSearchParams(location.search);
  if (['hokimlik', 'punkt', 'zavod'].includes(urlParams.get('kabinet'))) role = urlParams.get('kabinet');
  function fillActors() {
    const sel = $('#actorSel');
    const list = role === 'punkt' ? db.subyektlar.filter(s => s.turi === 'punkt' && s.holat === 'faol')
      : role === 'zavod' ? db.subyektlar.filter(s => s.turi === 'zavod') : [];
    sel.style.display = list.length ? '' : 'none';
    sel.innerHTML = list.map(s => `<option value="${s.id}">${esc(s.nomi)}</option>`).join('');
    if (list.length) { if (!list.some(s => s.id === actor)) actor = list[0].id; sel.value = actor; } else actor = null;
  }
  $('#roleSel').value = role;
  $('#roleSel').onchange = e => { role = e.target.value; try { localStorage.setItem('elom-role', role); } catch (x) {} fillActors(); applyNav(); go(defaultPage()); };
  $('#actorSel').onchange = e => { actor = e.target.value; try { localStorage.setItem('elom-actor', actor); } catch (x) {} render(); };
  const defaultPage = () => role === 'hokimlik' ? 'monitoring' : role === 'punkt' ? 'qabul' : 'jonatma';
  function applyNav() {
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('hidden', !a.dataset.roles.split(',').includes(role)));
  }
  const go = p => { if (location.hash !== '#' + p) location.hash = p; else render(); };

  /* ---------- Xavf (risk) qoidalari ---------- */
  function aktXavflari(a, base) {
    const list = [];
    const tp = sub(a.topshiruvchiId);
    const m = manba(a.manba);
    if (m.nazorat && !a.hujjat) list.push({ daraja: 'bad', matn: `“${m.nomi}” manbasi uchun kelib chiqishini tasdiqlovchi hujjat yo‘q` });
    else if (m.nazorat) list.push({ daraja: 'warn', matn: `Nazoratdagi manba: ${m.nomi} (hujjat: ${a.hujjat})` });
    if (a.tolov === 'naqd') list.push({ daraja: 'warn', matn: 'Naqd pulda hisob-kitob (naqdsiz to‘lov talab etiladi)' });
    if (tp.shaxs === 'jismoniy') {
      const oy = monthKey(a.sana);
      const jami = (base || db.aktlar).filter(x => x.topshiruvchiId === a.topshiruvchiId && monthKey(x.sana) === oy && x.holat !== 'bloklandi' && x.id !== a.id).reduce((s, x) => s + x.netto, 0) + a.netto;
      if (jami > R.limitJismoniyOylik) list.push({ daraja: 'warn', matn: `Jismoniy shaxsning oylik topshirig‘i ${fmt(jami)} kg (me’yor ${R.limitJismoniyOylik} kg)` });
    }
    if (!a.foto) list.push({ daraja: 'warn', matn: 'Lom fotosurati biriktirilmagan' });
    if (tp.holat === 'bloklangan') list.push({ daraja: 'bad', matn: 'Topshiruvchi bloklangan' });
    return list;
  }
  function barchaOgohlantirishlar() {
    const out = [];
    db.aktlar.forEach(a => aktXavflari(a).forEach(x => out.push({ key: a.id + '|' + x.matn, sana: a.sana, obyekt: a.id, punktId: a.punktId, ...x })));
    db.jonatmalar.filter(j => j.holat === 'qabul').forEach(j => {
      const f = (j.kg - j.qabulKg) / j.kg * 100;
      if (f > R.balansTafovut) out.push({ key: j.id + '|taf', sana: j.qabulSana, obyekt: j.id, punktId: j.punktId, daraja: 'bad', matn: `Jo‘natma tafovuti ${f.toFixed(1)}%: jo‘natildi ${fmt(j.kg)} kg, zavodda qabul ${fmt(j.qabulKg)} kg` });
    });
    db.jonatmalar.filter(j => j.holat === 'yolda' && (Date.now() - new Date(j.sana)) > 3 * 864e5).forEach(j =>
      out.push({ key: j.id + '|kech', sana: j.sana, obyekt: j.id, punktId: j.punktId, daraja: 'warn', matn: 'Jo‘natma 3 kundan ortiq yo‘lda — zavod qabulni tasdiqlamagan' }));
    return out.sort((a, b) => b.sana.localeCompare(a.sana));
  }
  const ochiqOgoh = () => barchaOgohlantirishlar().filter(o => !db.ogohlantirishHolati[o.key]);
  function updateBadge() { const n = ochiqOgoh().length; $('#alertCount').textContent = n || ''; }

  /* ---------- Ombor qoldig'i ---------- */
  function qoldiq(punktId) {
    const res = {};
    R.toifalar.forEach(x => res[x.kod] = 0);
    db.aktlar.filter(a => a.punktId === punktId && a.holat === 'qabul').forEach(a => res[a.toifa] += a.netto);
    db.jonatmalar.filter(j => j.punktId === punktId).forEach(j => res[j.toifa] -= j.kg);
    return res;
  }

  /* ---------- Sahifalar ---------- */
  const pages = {};

  pages.monitoring = () => {
    const chegara = new Date(Date.now() - 30 * 864e5).toISOString();
    const qabul = db.aktlar.filter(a => a.holat === 'qabul');
    const buOy = qabul.filter(a => a.sana >= chegara);
    const kgOy = buOy.reduce((s, a) => s + a.netto, 0);
    const summaOy = buOy.reduce((s, a) => s + a.summa, 0);
    const naqdsiz = buOy.length ? buOy.filter(a => a.tolov !== 'naqd').length / buOy.length * 100 : 0;
    const jonOy = db.jonatmalar.filter(j => j.sana >= chegara).reduce((s, j) => s + j.kg, 0);
    const punktlar = db.subyektlar.filter(s => s.turi === 'punkt');
    const ogoh = ochiqOgoh();
    // 30 kunlik dinamika
    const kunlar = [];
    for (let i = 29; i >= 0; i--) { const k = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10); kunlar.push({ k, kg: qabul.filter(a => a.sana.slice(0, 10) === k).reduce((s, a) => s + a.netto, 0) }); }
    const mx = Math.max(1, ...kunlar.map(x => x.kg));
    const byToifa = R.toifalar.map(x => ({ n: x.kod + ' — ' + x.nomi, kg: qabul.filter(a => a.toifa === x.kod).reduce((s, a) => s + a.netto, 0) }));
    const mxT = Math.max(1, ...byToifa.map(x => x.kg));
    const byMah = {};
    qabul.forEach(a => { const m = sub(a.topshiruvchiId).mahalla || '—'; byMah[m] = byMah[m] || { kg: 0, n: 0 }; byMah[m].kg += a.netto; byMah[m].n++; });
    const mahRows = Object.entries(byMah).sort((a, b) => b[1].kg - a[1].kg);
    const mxM = Math.max(1, ...mahRows.map(x => x[1].kg));

    return `
    <div class="grid kpis">
      <div class="card kpi"><div class="l">Qabul qilingan lom (30 kun)</div><div class="v">${t(kgOy)} t</div><div class="s">${buOy.length} ta elektron akt</div></div>
      <div class="card kpi"><div class="l">To‘langan summa (30 kun)</div><div class="v">${(summaOy / 1e6).toFixed(1)} mln</div><div class="s">so‘m</div></div>
      <div class="card kpi"><div class="l">Naqdsiz hisob-kitob ulushi</div><div class="v">${naqdsiz.toFixed(0)}%</div><div class="s">maqsad — 100%</div></div>
      <div class="card kpi"><div class="l">Qayta ishlovchiga jo‘natildi</div><div class="v">${t(jonOy)} t</div><div class="s">30 kun</div></div>
      <div class="card kpi"><div class="l">Qabul punktlari</div><div class="v">${punktlar.filter(p => p.holat === 'faol').length}</div><div class="s">${punktlar.filter(p => p.holat === 'kutilmoqda').length} ta ariza ko‘rib chiqilmoqda</div></div>
      <div class="card kpi"><div class="l">Ochiq ogohlantirishlar</div><div class="v" style="color:var(--bad)">${ogoh.length}</div><div class="s"><a href="#xavf">ko‘rish →</a></div></div>
    </div>
    <div class="grid two" style="margin-top:14px">
      <div class="card"><h2>Kunlik qabul dinamikasi (30 kun, kg)</h2>
        <div class="bars">${kunlar.map(x => `<div class="b" style="height:${x.kg / mx * 100}%" title="${d(x.k)}: ${fmt(x.kg)} kg"></div>`).join('')}</div>
        <div class="bars-x"><span>${d(kunlar[0].k)}</span><span>${d(kunlar[29].k)}</span></div>
      </div>
      <div class="card"><h2>Toifalar bo‘yicha (jami, kg)</h2>
        ${byToifa.map(x => `<div class="hbar"><span class="t">${esc(x.n)}</span><span class="track"><span class="fill" style="width:${x.kg / mxT * 100}%;display:block"></span></span><span class="n">${fmt(x.kg)}</span></div>`).join('')}
      </div>
    </div>
    <div class="grid two" style="margin-top:14px">
      <div class="card"><h2>Mahallalar kesimida (topshiruvchi manzili bo‘yicha)</h2>
        ${mahRows.map(([m, v]) => `<div class="hbar"><span class="t">${esc(m)}</span><span class="track"><span class="fill" style="width:${v.kg / mxM * 100}%;display:block;background:var(--accent)"></span></span><span class="n">${fmt(v.kg)} kg</span></div>`).join('')}
      </div>
      <div class="card"><h2>So‘nggi ogohlantirishlar</h2>
        ${ogoh.slice(0, 6).map(o => `<div style="margin-bottom:8px"><span class="tag ${o.daraja}">${o.daraja === 'bad' ? 'Yuqori' : 'O‘rta'}</span> <span class="code small">${o.obyekt}</span><div class="small">${esc(o.matn)}</div></div>`).join('') || '<p class="muted">Ochiq ogohlantirish yo‘q</p>'}
      </div>
    </div>
    <div class="card" style="margin-top:14px"><h2>Punktlar balansi: qabul → ombor → jo‘natma</h2>
      <div class="table-wrap"><table><thead><tr><th>Punkt</th><th>Mahalla</th><th class="num">Qabul, kg</th><th class="num">Jo‘natildi, kg</th><th class="num">Ombor qoldig‘i, kg</th><th>Holat</th></tr></thead><tbody>
      ${punktlar.map(p => { const q = qabul.filter(a => a.punktId === p.id).reduce((s, a) => s + a.netto, 0); const j = db.jonatmalar.filter(x => x.punktId === p.id).reduce((s, x) => s + x.kg, 0); const ql = q - j;
        return `<tr><td>${esc(p.nomi)}</td><td>${esc(p.mahalla)}</td><td class="num">${fmt(q)}</td><td class="num">${fmt(j)}</td><td class="num">${fmt(ql)}</td><td>${p.holat !== 'faol' ? '<span class="tag info">Ro‘yxatdan o‘tmoqda</span>' : ql < 0 ? '<span class="tag bad">Manfiy qoldiq</span>' : '<span class="tag ok">Muvofiq</span>'}</td></tr>`; }).join('')}
      </tbody></table></div>
    </div>
    <div class="card" style="margin-top:14px"><h2>Qora metall aylanmasining raqamli zanjiri</h2>
      <div class="flow"><span class="step">👤 Topshiruvchi (JShShIR/STIR)</span>→<span class="step">⚖️ Qabul punkti: tortish + foto + elektron akt</span>→<span class="step">💳 Naqdsiz to‘lov</span>→<span class="step">🏬 Ombor hisobi</span>→<span class="step">🚚 Elektron yo‘l varaqasi</span>→<span class="step">🏭 Qayta ishlovchi: qabul tasdig‘i</span>→<span class="step">📊 Hokimlik monitoringi</span></div>
    </div>`;
  };

  pages.qabul = () => {
    if (role !== 'punkt') return '<div class="card">Bu bo‘lim faqat lom qabul punkti kabineti uchun.</div>';
    const p = sub(actor);
    const topsh = db.subyektlar.filter(s => s.turi === 'topshiruvchi' && s.holat !== 'bloklangan');
    return `
    <div class="card">
      <h2>Yangi elektron qabul akti — ${esc(p.nomi)}</h2>
      <form id="qabulForm">
        <div class="row">
          <label class="f">Topshiruvchi (reyestrdan)
            <select name="topshiruvchiId" required><option value="">— tanlang —</option>
            ${topsh.map(s => `<option value="${s.id}">${esc(s.nomi)} · ${s.shaxs === 'jismoniy' ? 'JShShIR' : 'STIR'} ${esc(s.stir)}</option>`).join('')}</select>
            <span class="tiny muted">Reyestrda yo‘q bo‘lsa — avval “Ro‘yxatdan o‘tish” bo‘limida qo‘shing (OneID/MyID orqali).</span>
          </label>
          <label class="f">Lom toifasi
            <select name="toifa" required>${R.toifalar.map(x => `<option value="${x.kod}">${x.kod} — ${esc(x.nomi)}</option>`).join('')}</select></label>
          <label class="f">Kelib chiqish manbasi
            <select name="manba" required>${R.manbalar.map(x => `<option value="${x.kod}">${esc(x.nomi)}${x.nazorat ? ' ⚠' : ''}</option>`).join('')}</select></label>
        </div>
        <div class="row">
          <label class="f">Brutto, kg (tarozidan)<input name="brutto" type="number" min="1" step="1" required></label>
          <label class="f">Ifloslik / chegirma, kg<input name="chegirma" type="number" min="0" step="1" value="0"></label>
          <label class="f">Narx, so‘m/kg<input name="narx" type="number" min="1" step="1" required></label>
          <label class="f">To‘lov turi
            <select name="tolov"><option value="karta">Bank kartasiga o‘tkazma</option><option value="bank">Hisob raqamga (yuridik)</option><option value="naqd">Naqd pul</option></select></label>
        </div>
        <div class="row">
          <label class="f">Kelib chiqishini tasdiqlovchi hujjat (⚠ manbalar uchun majburiy)<input name="hujjat" placeholder="masalan: Hisobdan chiqarish dalolatnomasi №"></label>
          <label class="f">Avtotransport raqami (bo‘lsa)<input name="avto" placeholder="40 A 123 AB"></label>
          <label class="f">Lom fotosurati<input name="foto" type="file" accept="image/*" capture="environment"></label>
        </div>
        <div class="checks" id="checks"><span class="muted small">Tekshiruv natijalari shu yerda ko‘rinadi.</span></div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <button class="btn" type="submit">Aktni rasmiylashtirish</button>
          <span class="muted small" id="sumInfo"></span>
        </div>
      </form>
    </div>
    <div id="aktOut" style="margin-top:14px"></div>`;
  };
  function initQabul() {
    const f = $('#qabulForm'); if (!f) return;
    const setNarx = () => { f.narx.value = toifa(f.toifa.value).narx; };
    setNarx();
    f.toifa.onchange = () => { setNarx(); check(); };
    const draft = () => {
      const brutto = +f.brutto.value || 0, cheg = +f.chegirma.value || 0;
      const netto = Math.max(0, brutto - cheg);
      return { id: 'YANGI', sana: new Date().toISOString(), punktId: actor, topshiruvchiId: f.topshiruvchiId.value, toifa: f.toifa.value, manba: f.manba.value, hujjat: f.hujjat.value.trim(), brutto, netto, narx: +f.narx.value || 0, summa: netto * (+f.narx.value || 0), tolov: f.tolov.value, avto: f.avto.value.trim(), foto: f.foto.files.length > 0, holat: 'qabul' };
    };
    const check = () => {
      const a = draft();
      $('#sumInfo').textContent = a.netto ? `Netto: ${fmt(a.netto)} kg · To‘lov: ${fmt(a.summa)} so‘m` : '';
      if (!a.topshiruvchiId) { $('#checks').innerHTML = '<span class="muted small">Topshiruvchini tanlang.</span>'; return []; }
      const x = aktXavflari(a);
      $('#checks').innerHTML = (x.length ? x.map(i => `<div><span class="tag ${i.daraja}">${i.daraja === 'bad' ? 'Bloklanadi' : 'Ogohlantirish'}</span> ${esc(i.matn)}</div>`).join('') : '<div><span class="tag ok">✓</span> Barcha avtomatik tekshiruvlardan o‘tdi</div>')
        + `<div class="tiny muted">Avtomatik tekshiruv: reyestr, manba hujjati, oylik me’yor, to‘lov turi, fotosurat.</div>`;
      return x;
    };
    f.oninput = check; f.onchange = check;
    f.onsubmit = e => {
      e.preventDefault();
      const x = check(); const a = draft();
      if (!a.netto) return toast('Og‘irlikni kiriting');
      const n = db.aktlar.length + 1;
      a.id = 'EL-' + new Date().getFullYear() + '-' + String(n).padStart(6, '0');
      if (x.some(i => i.daraja === 'bad')) a.holat = 'bloklandi';
      db.aktlar.push(a); save(); updateBadge();
      $('#aktOut').innerHTML = aktKarta(a);
      toast(a.holat === 'bloklandi' ? 'Akt bloklandi — hokimlikka xabar yuborildi' : 'Akt ro‘yxatga olindi: ' + a.id);
      if (a.holat !== 'bloklandi') { f.reset(); setNarx(); check(); }
    };
  }
  function aktKarta(a) {
    const tp = sub(a.topshiruvchiId), p = sub(a.punktId), x = aktXavflari(a);
    return `<div class="akt card">
      <div class="muted small">ELEKTRON QABUL AKTI</div>
      <h3 class="code">${a.id}</h3>
      ${a.holat === 'bloklandi' ? '<span class="tag bad">BLOKLANGAN — to‘lov to‘xtatildi</span>' : '<span class="tag ok">Qabul qilindi</span>'}
      <dl>
        <dt>Sana</dt><dd>${dt(a.sana)}</dd>
        <dt>Qabul punkti</dt><dd>${esc(p.nomi)} (STIR ${esc(p.stir)})</dd>
        <dt>Topshiruvchi</dt><dd>${esc(tp.nomi)} · ${tp.shaxs === 'jismoniy' ? 'JShShIR' : 'STIR'} ${esc(tp.stir)}</dd>
        <dt>Toifa</dt><dd>${a.toifa} — ${esc(toifa(a.toifa).nomi)}</dd>
        <dt>Manba</dt><dd>${esc(manba(a.manba).nomi)}${a.hujjat ? '<br><span class="small">' + esc(a.hujjat) + '</span>' : ''}</dd>
        <dt>Brutto / Netto</dt><dd>${fmt(a.brutto)} kg / <b>${fmt(a.netto)} kg</b></dd>
        <dt>Narx / Summa</dt><dd>${fmt(a.narx)} so‘m/kg / <b>${fmt(a.summa)} so‘m</b></dd>
        <dt>To‘lov</dt><dd>${{ karta: 'Bank kartasi', bank: 'Hisob raqam', naqd: 'Naqd' }[a.tolov]}</dd>
        ${a.avto ? `<dt>Avtotransport</dt><dd>${esc(a.avto)}</dd>` : ''}
      </dl>
      ${x.length ? x.map(i => `<div class="small"><span class="tag ${i.daraja}">!</span> ${esc(i.matn)}</div>`).join('') : ''}
      <p class="tiny muted">Akt haqiqiyligini “Aktni tekshirish” bo‘limida raqam orqali tekshirish mumkin. Haqiqiy tizimda — QR-kod va elektron raqamli imzo.</p>
    </div>`;
  }

  pages.aktlar = () => {
    return `<div class="card">
      <div class="toolbar">
        <input id="fq" placeholder="Qidirish: akt raqami, F.I.Sh., JShShIR/STIR">
        <select id="ft"><option value="">Barcha toifalar</option>${R.toifalar.map(x => `<option>${x.kod}</option>`).join('')}</select>
        <select id="fh"><option value="">Barcha holatlar</option><option value="qabul">Qabul qilingan</option><option value="bloklandi">Bloklangan</option><option value="xavf">Ogohlantirishli</option></select>
        ${role === 'hokimlik' ? `<select id="fp"><option value="">Barcha punktlar</option>${db.subyektlar.filter(s => s.turi === 'punkt').map(s => `<option value="${s.id}">${esc(s.nomi)}</option>`).join('')}</select>` : ''}
        <button class="btn ghost small" id="csv">CSV yuklab olish</button>
        <span class="muted small" id="cnt"></span>
      </div>
      <div class="table-wrap"><table><thead><tr><th>Akt №</th><th>Sana</th><th>Punkt</th><th>Topshiruvchi</th><th>Toifa</th><th class="num">Netto, kg</th><th class="num">Summa, so‘m</th><th>To‘lov</th><th>Holat</th></tr></thead><tbody id="tb"></tbody></table></div>
    </div><div id="aktOut" style="margin-top:14px"></div>`;
  };
  function initAktlar() {
    if (!$('#tb')) return;
    const base = db.aktlar.filter(a => role !== 'punkt' || a.punktId === actor).slice().reverse();
    let cur = base;
    const draw = () => {
      const q = $('#fq').value.toLowerCase().trim(), tf = $('#ft').value, h = $('#fh').value, p = $('#fp') ? $('#fp').value : '';
      cur = base.filter(a => {
        const tp = sub(a.topshiruvchiId);
        if (q && !(a.id.toLowerCase().includes(q) || tp.nomi.toLowerCase().includes(q) || String(tp.stir).includes(q))) return false;
        if (tf && a.toifa !== tf) return false;
        if (p && a.punktId !== p) return false;
        if (h === 'qabul' && a.holat !== 'qabul') return false;
        if (h === 'bloklandi' && a.holat !== 'bloklandi') return false;
        if (h === 'xavf' && !aktXavflari(a).length) return false;
        return true;
      });
      $('#cnt').textContent = `${cur.length} ta akt · ${fmt(cur.reduce((s, a) => s + a.netto, 0))} kg`;
      $('#tb').innerHTML = cur.slice(0, 300).map(a => { const x = aktXavflari(a); return `<tr data-id="${a.id}" style="cursor:pointer">
        <td class="code">${a.id}</td><td>${dt(a.sana)}</td><td>${esc(sub(a.punktId).nomi)}</td><td>${esc(sub(a.topshiruvchiId).nomi)}</td><td>${a.toifa}</td>
        <td class="num">${fmt(a.netto)}</td><td class="num">${fmt(a.summa)}</td><td>${a.tolov === 'naqd' ? '<span class="tag warn">naqd</span>' : 'naqdsiz'}</td>
        <td>${a.holat === 'bloklandi' ? '<span class="tag bad">Bloklangan</span>' : x.length ? `<span class="tag warn">${x.length} ogoh.</span>` : '<span class="tag ok">Toza</span>'}</td></tr>`; }).join('');
    };
    ['fq', 'ft', 'fh', 'fp'].forEach(id => { const el = $('#' + id); if (el) el.oninput = el.onchange = draw; });
    $('#tb').onclick = e => { const tr = e.target.closest('tr'); if (!tr) return; const a = db.aktlar.find(x => x.id === tr.dataset.id); $('#aktOut').innerHTML = aktKarta(a); $('#aktOut').scrollIntoView({ behavior: 'smooth' }); };
    $('#csv').onclick = () => {
      const rows = [['Akt', 'Sana', 'Punkt', 'Topshiruvchi', 'JShShIR/STIR', 'Toifa', 'Manba', 'Netto_kg', 'Narx', 'Summa', 'Tolov', 'Holat']]
        .concat(cur.map(a => { const tp = sub(a.topshiruvchiId); return [a.id, dt(a.sana), sub(a.punktId).nomi, tp.nomi, tp.stir, a.toifa, manba(a.manba).nomi, a.netto, a.narx, a.summa, a.tolov, a.holat]; }));
      const csv = '﻿' + rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = 'e-lom-aktlar.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    draw();
  }

  pages.ombor = () => {
    const punktlar = db.subyektlar.filter(s => s.turi === 'punkt' && s.holat === 'faol' && (role !== 'punkt' || s.id === actor));
    return punktlar.map(p => { const q = qoldiq(p.id); const jami = Object.values(q).reduce((s, v) => s + v, 0);
      return `<div class="card" style="margin-bottom:14px"><h2>${esc(p.nomi)} <span class="muted small">· ${esc(p.manzil)}</span></h2>
      <div class="table-wrap"><table><thead><tr><th>Toifa</th><th class="num">Qoldiq, kg</th><th>Holat</th></tr></thead><tbody>
      ${R.toifalar.map(x => `<tr><td>${x.kod} — ${esc(x.nomi)}</td><td class="num">${fmt(q[x.kod])}</td><td>${q[x.kod] < 0 ? '<span class="tag bad">Hujjatsiz chiqim (manfiy)</span>' : q[x.kod] > 20000 ? '<span class="tag warn">Uzoq saqlanmoqda</span>' : '<span class="tag ok">Me’yorda</span>'}</td></tr>`).join('')}
      <tr><td><b>Jami</b></td><td class="num"><b>${fmt(jami)}</b></td><td></td></tr></tbody></table></div></div>`; }).join('') +
      '<p class="muted small">Qoldiq = elektron aktlar bo‘yicha qabul − elektron yo‘l varaqalari bo‘yicha jo‘natma. Manfiy qoldiq hisobga olinmagan (hujjatsiz) lom aylanmasini bildiradi.</p>';
  };

  pages.jonatma = () => {
    let list = db.jonatmalar.slice().reverse();
    if (role === 'punkt') list = list.filter(j => j.punktId === actor);
    if (role === 'zavod') list = list.filter(j => j.zavodId === actor);
    const zavodlar = db.subyektlar.filter(s => s.turi === 'zavod');
    const form = role === 'punkt' ? `<div class="card" style="margin-bottom:14px"><h2>Yangi elektron yo‘l varaqasi (ombordan jo‘natish)</h2>
      <form id="jForm"><div class="row">
        <label class="f">Qabul qiluvchi korxona<select name="zavodId">${zavodlar.map(z => `<option value="${z.id}">${esc(z.nomi)}</option>`).join('')}</select></label>
        <label class="f">Toifa<select name="toifa">${R.toifalar.map(x => `<option value="${x.kod}">${x.kod} (omborda ${fmt(qoldiq(actor)[x.kod])} kg)</option>`).join('')}</select></label>
        <label class="f">Og‘irlik, kg<input name="kg" type="number" min="1" required></label>
        <label class="f">Avtomobil raqami<input name="avto" required placeholder="40 123 KAA"></label>
        <label class="f">Haydovchi<input name="haydovchi" required></label>
      </div><button class="btn">Jo‘natishni rasmiylashtirish</button></form></div>` : '';
    return form + `<div class="card"><h2>Jo‘natmalar</h2><div class="table-wrap"><table><thead><tr><th>№</th><th>Sana</th><th>Punkt</th><th>Korxona</th><th>Toifa</th><th class="num">Jo‘natildi, kg</th><th class="num">Qabul, kg</th><th>Avto</th><th>Holat</th></tr></thead><tbody>
      ${list.map(j => { const f = j.qabulKg ? (j.kg - j.qabulKg) / j.kg * 100 : 0; return `<tr><td class="code">${j.id}</td><td>${d(j.sana)}</td><td>${esc(sub(j.punktId).nomi)}</td><td>${esc(sub(j.zavodId).nomi)}</td><td>${j.toifa}</td><td class="num">${fmt(j.kg)}</td>
        <td class="num">${j.qabulKg ? fmt(j.qabulKg) + (f > R.balansTafovut ? ` <span class="tag bad">−${f.toFixed(1)}%</span>` : '') : '—'}</td><td>${esc(j.avto)}</td>
        <td>${j.holat === 'qabul' ? '<span class="tag ok">Qabul qilindi</span>' : role === 'zavod' ? `<button class="btn ok small" data-qabul="${j.id}">Qabulni tasdiqlash</button>` : '<span class="tag info">Yo‘lda</span>'}</td></tr>`; }).join('')}
      </tbody></table></div></div>`;
  };
  function initJonatma() {
    const f = $('#jForm');
    if (f) f.onsubmit = e => {
      e.preventDefault();
      const kg = +f.kg.value; const q = qoldiq(actor)[f.toifa.value];
      if (kg > q) return toast(`Omborda ${f.toifa.value} toifasi ${fmt(q)} kg — undan ko‘p jo‘natib bo‘lmaydi`);
      const j = { id: 'JN-' + String(db.jonatmalar.length + 1).padStart(5, '0'), sana: new Date().toISOString(), punktId: actor, zavodId: f.zavodId.value, toifa: f.toifa.value, kg, avto: f.avto.value.trim(), haydovchi: f.haydovchi.value.trim(), holat: 'yolda', qabulKg: null, qabulSana: null };
      db.jonatmalar.push(j); save(); toast('Yo‘l varaqasi yaratildi: ' + j.id); render();
    };
    view.querySelectorAll('[data-qabul]').forEach(b => b.onclick = () => {
      const j = db.jonatmalar.find(x => x.id === b.dataset.qabul);
      const v = prompt(`${j.id}: zavod tarozisidagi og‘irlik (kg). Jo‘natilgan: ${j.kg} kg`, j.kg);
      if (v == null) return; const kg = +v; if (!kg) return toast('Noto‘g‘ri qiymat');
      j.qabulKg = kg; j.holat = 'qabul'; j.qabulSana = new Date().toISOString(); save(); updateBadge(); toast('Qabul tasdiqlandi'); render();
    });
  }

  pages.reyestr = () => {
    const turlar = { punkt: 'Yig‘uvchi (qabul punkti)', zavod: 'Qayta ishlovchi', topshiruvchi: 'Topshiruvchi' };
    return `<div class="card"><div class="toolbar">
      <select id="rt"><option value="">Barcha turlar</option>${Object.entries(turlar).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
      <input id="rq" placeholder="Nomi yoki STIR/JShShIR"></div>
      <div class="table-wrap"><table><thead><tr><th>ID</th><th>Turi</th><th>Nomi / F.I.Sh.</th><th>STIR / JShShIR</th><th>Mahalla</th><th>Telefon</th><th>Holat</th><th></th></tr></thead><tbody id="rb"></tbody></table></div></div>`;
  };
  function initReyestr() {
    if (!$('#rb')) return;
    const turlar = { punkt: 'Yig‘uvchi', zavod: 'Qayta ishlovchi', topshiruvchi: 'Topshiruvchi' };
    const draw = () => {
      const tt = $('#rt').value, q = $('#rq').value.toLowerCase();
      $('#rb').innerHTML = db.subyektlar.filter(s => (!tt || s.turi === tt) && (!q || s.nomi.toLowerCase().includes(q) || String(s.stir).includes(q))).map(s => `<tr>
        <td class="code">${s.id}</td><td>${turlar[s.turi]}<div class="tiny muted">${s.shaxs}</div></td><td>${esc(s.nomi)}${s.tarozi ? `<div class="tiny muted">Tarozi: ${esc(s.tarozi)}</div>` : ''}</td><td>${esc(s.stir)}</td><td>${esc(s.mahalla)}</td><td>${esc(s.telefon)}</td>
        <td>${s.holat === 'faol' ? '<span class="tag ok">Faol</span>' : s.holat === 'kutilmoqda' ? '<span class="tag info">Ko‘rib chiqilmoqda</span>' : '<span class="tag bad">Bloklangan</span>'}</td>
        <td style="white-space:nowrap">${s.holat === 'kutilmoqda' ? `<button class="btn ok small" data-a="tasdiq" data-id="${s.id}">Tasdiqlash</button> <button class="btn bad small" data-a="rad" data-id="${s.id}">Rad etish</button>` : s.holat === 'faol' && s.turi !== 'zavod' ? `<button class="btn ghost small" data-a="blok" data-id="${s.id}">Bloklash</button>` : s.holat === 'bloklangan' ? `<button class="btn ghost small" data-a="tasdiq" data-id="${s.id}">Faollashtirish</button>` : ''}</td></tr>`).join('');
    };
    $('#rt').onchange = draw; $('#rq').oninput = draw;
    $('#rb').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const s = db.subyektlar.find(x => x.id === b.dataset.id);
      s.holat = b.dataset.a === 'tasdiq' ? 'faol' : 'bloklangan'; save(); fillActors(); toast(`${s.nomi}: holat “${s.holat}”`); draw(); updateBadge();
    };
    draw();
  }

  pages.royxat = () => `<div class="grid two">
    <div class="card"><h2>Platformada ro‘yxatdan o‘tish arizasi</h2>
    <form id="rForm">
      <div class="row">
        <label class="f">Ishtirokchi turi<select name="turi"><option value="topshiruvchi">Topshiruvchi (lom topshiruvchi)</option><option value="punkt">Yig‘uvchi (lom qabul punkti)</option><option value="zavod">Qayta ishlovchi korxona</option></select></label>
        <label class="f">Shaxs turi<select name="shaxs"><option value="jismoniy">Jismoniy shaxs</option><option value="yakka">Yakka tartibdagi tadbirkor</option><option value="yuridik">Yuridik shaxs</option></select></label>
      </div>
      <div class="row">
        <label class="f">Nomi / F.I.Sh.<input name="nomi" required></label>
        <label class="f">STIR yoki JShShIR<input name="stir" required pattern="\\d{9}|\\d{14}" title="STIR — 9 raqam, JShShIR — 14 raqam"></label>
      </div>
      <div class="row">
        <label class="f">Mahalla<select name="mahalla">${R.mahallalar.map(m => `<option>${m}</option>`).join('')}</select></label>
        <label class="f">Telefon<input name="telefon" required placeholder="+998 __ ___ __ __"></label>
      </div>
      <div class="row"><label class="f">Manzil (punkt joylashuvi)<input name="manzil"></label>
        <label class="f">Tarozi turi va sertifikati (punkt/korxona uchun)<input name="tarozi"></label></div>
      <button class="btn">Arizani yuborish</button>
    </form></div>
    <div class="card"><h2>Ro‘yxatdan o‘tish tartibi (2.3-band loyihasi)</h2>
      <ol class="small">
        <li><b>Identifikatsiya:</b> jismoniy shaxslar — OneID/MyID (JShShIR), yuridik shaxslar — ERI kaliti (STIR). Ma’lumotlar Davlat soliq qo‘mitasi va Adliya reyestrlari bilan avtomatik solishtiriladi.</li>
        <li><b>Topshiruvchi</b> (jismoniy shaxs) — darhol faollashtiriladi; oylik me’yordan oshsa — qo‘shimcha tekshiruv.</li>
        <li><b>Yig‘uvchi (qabul punkti)</b> — ariza + hudud, sertifikatlangan tarozi, videokuzatuv mavjudligi; tuman hokimligi va mahalla yettiligi 5 ish kunida joyida o‘rganib tasdiqlaydi.</li>
        <li><b>Qayta ishlovchi</b> — litsenziya/ruxsatnoma, avtotarozi ma’lumotlari; viloyat darajasida tasdiqlanadi.</li>
        <li>Tasdiqlangandan so‘ng subyektga elektron kabinet va QR-identifikator beriladi. Ro‘yxatdan o‘tmagan subyekt bilan lom oldi-sotdisi platformada rasmiylashtirilmaydi.</li>
        <li>Qoidabuzarlik aniqlanganda — kabinet bloklanadi, ma’lumot huquqni muhofaza qiluvchi organlarga yuboriladi.</li>
      </ol></div></div>`;
  function initRoyxat() {
    const f = $('#rForm'); if (!f) return;
    f.onsubmit = e => {
      e.preventDefault();
      if (db.subyektlar.some(s => s.stir === f.stir.value.trim())) return toast('Bu STIR/JShShIR bilan subyekt allaqachon ro‘yxatda');
      const pre = { punkt: 'P-', zavod: 'Z-', topshiruvchi: 'T-' }[f.turi.value];
      const id = pre + String(db.subyektlar.filter(s => s.id.startsWith(pre)).length + 1).padStart(3, '0') + 'N';
      db.subyektlar.push({ id, turi: f.turi.value, shaxs: f.shaxs.value, nomi: f.nomi.value.trim(), stir: f.stir.value.trim(), mahalla: f.mahalla.value, manzil: f.manzil.value.trim(), telefon: f.telefon.value.trim(), tarozi: f.tarozi.value.trim(), holat: f.turi.value === 'topshiruvchi' ? 'faol' : 'kutilmoqda', sana: new Date().toISOString() });
      save(); f.reset(); toast(f.turi.value === 'topshiruvchi' ? 'Topshiruvchi ro‘yxatga olindi: ' + id : 'Ariza yuborildi: ' + id + ' — hokimlik tasdig‘ini kuting');
    };
  }

  pages.xavf = () => {
    const all = barchaOgohlantirishlar();
    const ochiq = all.filter(o => !db.ogohlantirishHolati[o.key]);
    return `<div class="grid kpis" style="margin-bottom:14px">
      <div class="card kpi"><div class="l">Ochiq</div><div class="v" style="color:var(--bad)">${ochiq.length}</div></div>
      <div class="card kpi"><div class="l">Yuqori xavfli</div><div class="v">${ochiq.filter(o => o.daraja === 'bad').length}</div></div>
      <div class="card kpi"><div class="l">Ko‘rib chiqilgan</div><div class="v">${all.length - ochiq.length}</div></div></div>
    <div class="card"><h2>Avtomatik aniqlangan holatlar</h2>
      <p class="muted small">Qoidalar: hujjatsiz nazoratdagi manba (temir yo‘l, elektr, kommunal) · naqd to‘lov · jismoniy shaxs oylik me’yori (${R.limitJismoniyOylik} kg) · fotosuratsiz akt · jo‘natma tafovuti &gt; ${R.balansTafovut}% · 3 kundan ortiq yo‘ldagi yuk.</p>
      <div class="table-wrap"><table><thead><tr><th>Daraja</th><th>Sana</th><th>Obyekt</th><th>Punkt</th><th>Tavsif</th><th></th></tr></thead><tbody>
      ${ochiq.slice(0, 200).map(o => `<tr><td><span class="tag ${o.daraja}">${o.daraja === 'bad' ? 'Yuqori' : 'O‘rta'}</span></td><td>${d(o.sana)}</td><td class="code">${o.obyekt}</td><td>${esc(sub(o.punktId).nomi)}</td><td>${esc(o.matn)}</td>
        <td><button class="btn ghost small" data-k="${esc(o.key)}">Ko‘rib chiqildi</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Ochiq holat yo‘q</td></tr>'}
      </tbody></table></div></div>`;
  };
  function initXavf() {
    view.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { db.ogohlantirishHolati[b.dataset.k] = new Date().toISOString(); save(); updateBadge(); render(); });
  }

  pages.tekshir = () => `<div class="card"><h2>Elektron akt haqiqiyligini tekshirish</h2>
    <div class="toolbar"><input id="kq" placeholder="EL-2026-000001" style="min-width:260px"><button class="btn" id="kb">Tekshirish</button></div>
    <p class="muted small">Inspektor, IIO xodimi yoki qayta ishlovchi korxona lom kelib chiqishini akt raqami (haqiqiy tizimda — QR-kod) orqali tekshiradi.</p></div>
    <div id="aktOut" style="margin-top:14px"></div>`;
  function initTekshir() {
    const b = $('#kb'); if (!b) return;
    b.onclick = () => { const a = db.aktlar.find(x => x.id.toLowerCase() === $('#kq').value.trim().toLowerCase());
      $('#aktOut').innerHTML = a ? aktKarta(a) : '<div class="card"><span class="tag bad">Topilmadi</span> Bunday raqamli akt platformada ro‘yxatdan o‘tmagan.</div>'; };
    $('#kq').onkeydown = e => { if (e.key === 'Enter') b.click(); };
    if (urlParams.get('akt')) { $('#kq').value = urlParams.get('akt'); b.click(); } // QR-kod havolasi
  }

  const titles = { monitoring: 'Monitoring — tuman hokimligi', qabul: 'Lom qabul qilish', aktlar: 'Elektron qabul aktlari', ombor: 'Ombor qoldig‘i', jonatma: 'Jo‘natmalar va yo‘l varaqalari', reyestr: 'Subyektlar reyestri', royxat: 'Ro‘yxatdan o‘tish', xavf: 'Ogohlantirishlar (xavf tahlili)', tekshir: 'Aktni tekshirish' };
  const inits = { qabul: initQabul, aktlar: initAktlar, jonatma: initJonatma, reyestr: initReyestr, royxat: initRoyxat, xavf: initXavf, tekshir: initTekshir };

  function render() {
    let p = location.hash.slice(1) || defaultPage();
    const link = document.querySelector(`#nav a[href="#${p}"]`);
    if (!pages[p] || (link && link.classList.contains('hidden'))) { p = defaultPage(); history.replaceState(null, '', '#' + p); }
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + p));
    $('#pageTitle').textContent = titles[p];
    view.innerHTML = pages[p]();
    (inits[p] || (() => {}))();
    updateBadge();
    $('#sidebar').classList.remove('open');
  }
  window.addEventListener('hashchange', render);
  $('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
  $('#resetDemo').onclick = () => { if (confirm('Barcha kiritilgan ma’lumotlar o‘chirilib, demo ma’lumotlar tiklansinmi?')) { db = window.ELOM_SEED(); save(); fillActors(); render(); toast('Demo ma’lumotlar tiklandi'); } };

  fillActors(); applyNav(); render();
})();
