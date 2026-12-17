/* Ядро прототипа «Моя мотивация»: роль, видимость, расчёт ЗП, шапка.
 * Расчёт один на все экраны — calc(). Видимость — canSee(). На них же работает автотест. */
(function () {
  const D = window.DEMO;
  const KEY = 'mkmotiv.v6';

  // ── Хранилище: роль и правки мотивации (версии по месяцам) ──
  let mem = null;
  const fresh = () => ({ userId: 'mk4', motivation: JSON.parse(JSON.stringify(D.MOTIVATION)), log: [], splits: {} });
  function load() {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { mem = null; }
    if (!mem || !mem.motivation) mem = fresh();
    if (!mem.splits) mem.splits = {};
    return mem;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* без хранилища */ } }
  function reset() { try { localStorage.removeItem(KEY); } catch (e) {} mem = null; location.reload(); }
  const qs = new URLSearchParams(location.search);
  if (qs.get('as')) { load().userId = qs.get('as'); save(); }

  const user = () => D.USERS.find((u) => u.id === load().userId) || D.USERS[0];
  const byId = (id) => D.USERS.find((u) => u.id === id);
  const mks = () => D.USERS.filter((u) => u.role === 'communicator');
  const mot = (month = D.MONTH.key) => load().motivation[month];

  // ── Видимость: МК — только себя; РОП — свой отдел; руководство — всех ──
  function canSee(viewer, mk) {
    if (!mk || mk.role !== 'communicator') return false;
    if (viewer.role === 'communicator') return viewer.id === mk.id;
    if (viewer.role === 'sales_head') return viewer.dept === mk.dept;
    return false;
  }
  const canEditMotivation = (u) => u.role === 'sales_head'; // решение 17.12.2026: настройки — у РОП

  // ── Расчёт ──
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  function step(p, m) { let i = -1; m.forEach(([t], j) => { if (p >= t) i = j; }); return i; }
  // Ступень с защитой от одной сделки: ступень — по прибыли без крупнейшей сделки, если та ≥ доли прибыли
  function stepOf(p, big, M) {
    const m = M.matrix, full = step(p, m);
    let s = full, lowered = false;
    if (M.single.on && big > 0 && big >= p * M.single.share) {
      let ex = step(Math.max(0, p - big), m);
      if (M.single.maxDrop > 0) ex = Math.max(ex, full - M.single.maxDrop);
      s = Math.min(full, ex); lowered = s < full;
    }
    return { s, full, lowered, rate: s < 0 ? 0 : m[s][1], rateFull: full < 0 ? 0 : m[full][1] };
  }
  function cutPoints(share, thr, n, minN) { return share == null || (minN && n < minN) ? 0 : Math.max(0, Math.round((thr - share) * 100)); }

  // Счета в мотивации МК с учётом замещений. part — прибыль, которая идёт этому МК.
  // Сделка делится сама, если свершилась (стала и оплачена, и отгружена) во время отсутствия основного МК с заместителем.
  // РОП может вручную добавить сделку к делению или поставить по ней свою долю (load().splits).
  const doneAt = (i) => (i.paid > i.shipped ? i.paid : i.shipped);
  const inAbs = (i, a) => doneAt(i) >= a.from && doneAt(i) <= a.to;
  function splitOf(owner, i, M = mot()) {
    if (i.isReturn) return null;
    const a = (owner.absences || []).find((x) => x.sub && inAbs(i, x));
    const ov = load().splits[i.no];
    if (ov) return { sub: ov.sub, main: ov.main, auto: !!a, manual: true, by: ov.by, at: ov.at, reason: ov.reason };
    return a ? { sub: a.sub, main: M.subst.mainShare, auto: true } : null;
  }
  function creditedOf(mk, M = mot()) {
    const full = (i) => i.profit + (i.noCost ? i.noCost.est : 0);
    const own = mk.credited.map((i) => {
      const s = splitOf(mk, i, M);
      return s ? { ...i, full: full(i), share: s.main, part: full(i) * s.main, subBy: s.sub, split: s } : { ...i, full: full(i), share: 1, part: full(i) };
    });
    const asSub = D.USERS.filter((o) => o.role === 'communicator' && o.id !== mk.id).flatMap((o) => o.credited.map((i) => [i, splitOf(o, i, M)])
      .filter(([, s]) => s && s.sub === mk.id).map(([i, s]) => ({ ...i, full: full(i), share: 1 - s.main, part: full(i) * (1 - s.main), subFor: o.id, split: s })));
    return own.concat(asSub);
  }
  // Замещения МК за месяц: получено за замещение коллег и отдано заместителям
  function substOf(mk, M = mot()) {
    const cr = creditedOf(mk, M);
    const got = cr.filter((i) => i.subFor), gave = cr.filter((i) => i.subBy);
    return { got: sum(got, (i) => i.part), gotN: got.length, gave: sum(gave, (i) => i.full - i.part), gaveN: gave.length };
  }

  // mode: 'now' — если месяц закончится сегодня; 'forecast' — к концу месяца при текущем темпе
  function calc(mk, mode = 'now', M = mot()) {
    const Mo = D.MONTH;
    // засчитанные: отгружены по УПД и оплачены; возвраты — с минусом. Строки УПД без себестоимости — по оценке НОВЫ
    const cr = creditedOf(mk, M);
    const est = sum(cr, (i) => (i.noCost ? i.noCost.est * i.share : 0));
    const profitNow = sum(cr, (i) => i.part);
    const big = cr.reduce((m, i) => Math.max(m, i.isReturn ? 0 : i.part), 0);
    const workedNow = Mo.passedDays - mk.absentPassed;
    const remaining = Mo.workDays - Mo.passedDays - mk.absentPlanned;
    const worked = mode === 'now' ? workedNow : workedNow + remaining;
    const profit = mode === 'now' ? profitNow : profitNow + (workedNow > 0 ? (profitNow / workedNow) * remaining : 0);
    const salary = M.salary * Math.max(0, worked) / Mo.workDays;
    const st = stepOf(profit, big, M);
    const bonusFull = profit * st.rateFull, bonus = profit * st.rate;
    const prem = Math.min(bonus, Math.max(0, M.cap - salary));
    // SLA одним котлом: письма клиентов + задачи фокуса, обработанные за 1 рабочий час
    const slaN = mk.mail + (mk.tasks || 0), slaOk = mk.ok + (mk.tasksOk || 0);
    const sla = slaN > 0 ? slaOk / slaN : null;
    const slaPts = cutPoints(sla, M.sla.threshold, slaN, M.sla.minMail);
    const slaCut = slaPts * Math.max(M.sla.cutPct * prem, M.sla.cutMin);
    const cut = Math.min(prem, slaCut);
    const total = salary + prem - cut;
    return { mode, profit, profitNow, est, big, bigShare: profit ? big / profit : 0, worked, workedNow, salary, ...st, bonusFull, bonus, lost: bonusFull - bonus,
      prem, capped: bonus > prem, sla, slaPts, slaCut: cut, cut, total,
      hand: total * (1 - M.ndfl), slaSkip: sla != null && slaN < M.sla.minMail, slaN, slaOk };
  }
  // Вероятность оплаты отправленного счёта: сглаженная конверсия клиента × поправки (VIP, ПК, открыт, давность)
  function prob(q, M = mot()) {
    const P = M.prob, why = [];
    let p = (q.cPaid + P.prior * P.priorWeight) / (q.cSent + P.priorWeight);
    why.push(`клиент оплатил ${q.cPaid} из ${q.cSent} счетов`);
    if (q.vip) { p *= P.vip; why.push('VIP'); }
    if (q.pk) { p *= P.pk; why.push('постоянный клиент'); }
    if (q.opened) { p *= P.opened; why.push('открыт клиентом'); }
    if (q.ageDays > 30) { p *= P.age30; why.push(`отправлен ${q.ageDays} дн. назад`); } else if (q.ageDays > 14) { p *= P.age14; why.push(`отправлен ${q.ageDays} дн. назад`); }
    p = Math.min(P.max, p);
    return { p, level: p >= P.high ? 'high' : p >= P.low ? 'mid' : 'low', why };
  }
  // Сколько писем подряд нужно обработать вовремя, чтобы выйти на порог
  const toThreshold = (ok, n, thr) => (n && ok / n < thr ? Math.ceil((thr * n - ok) / (1 - thr)) : 0);

  // ── Форматы ──
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (v) => Math.round(v).toLocaleString('ru-RU');
  const rub = (v) => nf(v) + ' ₽';
  const pc = (v, d = 1) => (v * 100).toLocaleString('ru-RU', { maximumFractionDigits: d }) + '%';
  const mln = (v) => (v / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 });
  const shortName = (n) => { const [f, i] = n.split(' '); return i ? `${f} ${i[0]}.` : f; };
  const rangeText = (M, s) => { const m = M.matrix; if (s < 0) return `0 – ${nf(m[0][0] - 1)} ₽`; return m[s + 1] ? `${nf(m[s][0])} – ${nf(m[s + 1][0] - 1)} ₽` : `от ${nf(m[s][0])} ₽`; };

  // Шкала диапазонов: подсвечен диапазон, по которому считается процент; пунктир — диапазон по всей прибыли, если понижен
  function scaleHtml(c, M, f) {
    const m = M.matrix, rg = [[0, m[0][0], 0], ...m.map(([t, r], j) => [t, m[j + 1]?.[0], r])];
    return `<div class="scale">${rg.map(([a, b, r], j) => `<div class="${j === c.s + 1 ? 'on' : ''} ${c.lowered && j === c.full + 1 ? 'was' : ''} ${f && j === f.s + 1 && f.s !== c.s ? 'fc' : ''}"><b>${pc(r)}</b>${b == null ? 'от ' + mln(a) : a === 0 ? 'до ' + mln(b) : mln(a) + '–' + mln(b)} млн</div>`).join('')}</div>`;
  }

  function renderTopbar(active) {
    const u = user();
    const groups = [['communicator', D.USERS.filter((x) => x.role === 'communicator')], ['sales_head', D.USERS.filter((x) => x.role === 'sales_head')]];
    const opts = groups.map(([r, list]) => `<optgroup label="${esc(D.ROLES[r])}">${list.map((x) => `<option value="${x.id}" ${x.id === u.id ? 'selected' : ''}>${esc(x.name)}${x.dept ? ' · ' + esc(D.DEPTS[x.dept]) : ''}</option>`).join('')}</optgroup>`).join('');
    const nav = [['index', 'index.html', 'Сценарий'], ['me', 'me.html', 'Моя мотивация']];
    if (u.role !== 'communicator') nav.push(['team', 'team.html', 'Мотивация отдела']);
    if (canEditMotivation(u)) nav.push(['settings', 'settings.html', 'Настройки мотивации']);
    const el = document.createElement('header');
    el.className = 'topbar';
    el.innerHTML = `
      <span class="brand">Nova ERP<small>прототип · мотивация МК</small></span>
      <nav class="topnav">${nav.map(([k, h, t]) => `<a href="${h}" class="${active === k ? 'active' : ''}">${t}</a>`).join('')}</nav>
      <span class="spacer"></span>
      <div class="rolebox">
        <label for="roleSel">Смотрю как</label>
        <select id="roleSel" class="select">${opts}</select>
        <button type="button" class="btn sm" id="themeQuick" title="Светлая / тёмная тема" aria-label="Светлая / тёмная тема" style="font-size:15px;min-width:34px">${document.documentElement.classList.contains('dark') ? '☀' : '☾'}</button>
        <button class="btn sm" id="resetBtn" title="Вернуть демо к началу">Сбросить демо</button>
      </div>`;
    document.body.prepend(el);
    el.querySelector('#roleSel').onchange = (e) => { load().userId = e.target.value; save(); const p = new URLSearchParams(location.search); p.delete('as'); p.delete('mk'); location.search = p.toString(); };
    el.querySelector('#themeQuick').onclick = () => { if (!window.NOVA_THEME) return; window.NOVA_THEME.set(document.documentElement.classList.contains('dark') ? 'light' : 'dark'); el.querySelector('#themeQuick').textContent = document.documentElement.classList.contains('dark') ? '☀' : '☾'; };
    el.querySelector('#resetBtn').onclick = () => { if (confirm('Сбросить роль и настройки мотивации к началу демо?')) reset(); };
  }

  window.APP = { D, load, save, user, byId, mks, mot, canSee, canEditMotivation, calc, stepOf, prob, creditedOf, substOf, toThreshold, esc, nf, rub, pc, mln, shortName, rangeText, scaleHtml, renderTopbar, sum };
})();
