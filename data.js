/* Демо-данные прототипа. Люди, клиенты, счета и суммы выдуманы. */
(function () {
  // Детерминированный генератор, чтобы демо было одинаковым у всех
  let seed = 20261217;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const r100 = (v) => Math.round(v / 100) * 100;

  const TODAY = '2026-12-17';
  const MONTH = { key: '2026-12', title: 'Декабрь 2026', workDays: 22, passedDays: 13, // рабочих дней в месяце / прошло с учётом сегодня
    days: ['01', '02', '03', '04', '07', '08', '09', '10', '11', '14', '15', '16', '17', '18', '21', '22', '23', '24', '25', '28', '29', '30'] };

  const DEPTS = { d1: 'Отдел продаж 1', d2: 'Отдел продаж 2' };
  const ROLES = { communicator: 'Коммуникатор', sales_head: 'РОП' };

  // Клиенты: VIP, постоянный клиент (ПК), конверсия счетов в оплату за 12 месяцев
  const CLIENTS = ['ТехноСталь', 'ПромАрматура', 'Северный завод', 'ЭнергоМонтаж', 'Уралхиммаш', 'ГидроСервис', 'НПО Вектор', 'Балтийская верфь', 'КамаТранс', 'Сибнефтемаш', 'ТеплоКом', 'АгроТехСнаб', 'Волга-Пласт', 'ДонМеталл', 'Ростех-Ресурс', 'СтройИнвест', 'Химпром-Юг', 'Металлист', 'ЛенЭлектро', 'ВодоКанал-Сервис', 'Новострой', 'Тула-Насос', 'АрктикГаз', 'Профкомплект']
    .map((name, i) => ({ name, vip: i % 7 === 1, pk: i % 3 === 0, sent: 4 + Math.floor(rnd() * 40), conv: 0.15 + rnd() * 0.6 }))
    .map((c) => ({ ...c, paid: Math.round(c.sent * c.conv) }));

  // Профиль МК: прибыль за месяц (прогноз декабря, ₽), писем, доля вовремя, отдел
  const P = [
    ['Мельникова Ольга', 6270000, 1410, 0.62, 'd1'], ['Савченко Игорь', 5530000, 1790, 0.95, 'd1'],
    ['Белова Кира', 5290000, 2080, 0.92, 'd2'], ['Орлов Тимур', 5160000, 1070, 0.51, 'd1'],
    ['Гусева Дина', 4180000, 1020, 0.74, 'd2'], ['Ковалёва Марина', 4110000, 820, 0.94, 'd1'],
    ['Лапин Степан', 3180000, 1220, 0.56, 'd2'], ['Егоров Глеб', 3120000, 1590, 0.99, 'd1'],
    ['Никитина Вера', 2710000, 1170, 0.85, 'd2'], ['Фомин Артём', 2550000, 1320, 0.64, 'd1'],
    ['Захарова Ника', 2280000, 1630, 0.95, 'd2'], ['Тарасов Ильдар', 2020000, 1120, 0.82, 'd1'],
    ['Семёнов Павел', 2000000, 1530, 0.89, 'd2'], ['Рябов Виктор', 1960000, 570, 0.47, 'd1'],
    ['Кузьмина Нина', 1630000, 1110, 0.9, 'd2'], ['Миронова Лада', 1480000, 860, 0.93, 'd1'],
    ['Хасанова Регина', 1460000, 190, 0.29, 'd2'], ['Громова Анна', 960000, 500, 0.77, 'd1'],
    ['Исаева Гуля', 940000, 830, 0.59, 'd2'], ['Панова Лиза', 850000, 620, 0.51, 'd1'],
  ];
  const BLOCKERS = ['3 позиции не подобраны ИИваном', 'ждёт ответа поставщика', 'позиция у сметчика', 'нет срока поставки по 2 позициям', 'нужен синоним — у РСГ', 'ждёт согласования скидки'];
  const SHIP_STATE = ['на отгрузке', 'ждёт поставки', 'собирается на складе', 'ждёт поставки от поставщика'];

  const USERS = [];
  let qn = 1000;
  const no = () => `С-2612-${String(++qn)}`;
  const day = (lo, hi) => MONTH.days[Math.max(0, Math.min(MONTH.passedDays - 1, lo + Math.floor(rnd() * (hi - lo + 1))))];

  P.forEach(([name, monthProfit, mail, sla, dept], i) => {
    const id = 'mk' + (i + 1);
    const f = MONTH.passedDays / MONTH.workDays;
    // Засчитанные счета: отгружены по УПД и оплачены. Прибыль — из УПД (выручка без НДС − фактическая себестоимость)
    let left = monthProfit * f * (0.9 + rnd() * 0.2);
    const credited = [];
    const add = (profit) => {
      const margin = 0.12 + rnd() * 0.22, paidIdx = Math.floor(rnd() * MONTH.passedDays), shipIdx = Math.min(MONTH.passedDays - 1, paidIdx + Math.floor(rnd() * 3));
      credited.push({ no: no(), client: pick(CLIENTS).name, profit, revenue: r100(profit / margin), paid: MONTH.days[paidIdx], shipped: MONTH.days[shipIdx],
        noCost: rnd() < 0.12 ? { lines: 1 + Math.floor(rnd() * 2), revenue: r100(5000 + rnd() * 60000) } : null });
      const nc = credited[credited.length - 1].noCost; if (nc) nc.est = r100(nc.revenue * 0.22); // оценка НОВЫ по строкам счёта
    };
    // У mk4 одна крупная сделка — на ней показываем защиту; у mk2 две крупные — защита проверяется, но процент не меняется
    if (id === 'mk4') { add(Math.round(left * 0.52)); left *= 0.48; }
    if (id === 'mk2') { left = 3800000; add(1216000); add(1140000); left -= 2356000; }
    while (left > 15000) { const p = Math.min(left, r100(12000 + rnd() ** 2.2 * 260000)); add(p); left -= p; }
    // Хасанова в отпуске 08–11.12, замещала Кузьмина: счёт, закрытый в эти дни, делится между ними
    if (id === 'mk17') credited.push({ no: no(), client: 'КамаТранс', profit: 184000, revenue: 920000, paid: '09', shipped: '10', noCost: null });
    // Оплачен в отпуске, отгружен после выхода — сам не делится, РОП может добавить к делению вручную
    if (id === 'mk17') credited.push({ no: no(), client: 'Химпром-Юг', profit: 97300, revenue: 512000, paid: '11', shipped: '14', noCost: null });
    if (id === 'mk1') credited.push({ no: no(), client: 'ТеплоКом', profit: -48200, revenue: -310000, paid: '08', shipped: '10', isReturn: true });

    // Возможности
    const est = () => r100(15000 + rnd() ** 2 * 240000);
    const notLoaded = Array.from({ length: 2 + Math.floor(rnd() * 4) }, () => ({ no: no(), client: pick(CLIENTS).name, profit: est(), ready: 40 + Math.floor(rnd() * 55), blocker: pick(BLOCKERS), since: day(6, 12) }));
    const notSent = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => ({ no: no(), client: pick(CLIENTS).name, profit: est(), readySince: day(9, 12) }));
    const sentUnpaid = Array.from({ length: 4 + Math.floor(rnd() * 7) }, () => {
      const c = pick(CLIENTS), age = Math.floor(rnd() * 40);
      return { no: no(), client: c.name, profit: est(), ageDays: age, opened: rnd() < 0.55, vip: c.vip, pk: c.pk, cSent: c.sent, cPaid: c.paid };
    });
    const paidNotShipped = Array.from({ length: Math.floor(rnd() * 4) }, () => ({ no: no(), client: pick(CLIENTS).name, profit: est(), paid: day(4, 12), state: pick(SHIP_STATE) }));
    if (id === 'mk4') sentUnpaid.push({ no: no(), client: 'Балтийская верфь', profit: 640000, ageDays: 3, opened: true, vip: true, pk: true, cSent: 22, cPaid: 17 });

    const mailNow = Math.round(mail * f), okNow = Math.round(mailNow * sla);
    const absent = id === 'mk17' ? 4 : id === 'mk18' ? 1 : 0; // отпуск / отгул в прошедших днях
    const today = { mail: 20 + Math.floor(rnd() * 70) };
    today.ok = Math.round(today.mail * Math.min(1, sla + (rnd() - 0.5) * 0.15));
    // Задачи фокуса: обработаны за 1 рабочий час от момента, когда задача стала доступна МК (без rnd — чтобы не сдвигать остальные данные)
    const tShare = Math.max(0.3, Math.min(1, sla + (((i * 37) % 11) - 5) / 50));
    const tasks = Math.round(mailNow * (0.25 + ((i * 13) % 7) / 20)), tasksOk = Math.round(tasks * tShare);
    today.tasks = Math.round(today.mail * 0.4); today.tasksOk = Math.round(today.tasks * tShare);
    USERS.push({ id, name, role: 'communicator', dept, credited, notLoaded, notSent, sentUnpaid, paidNotShipped, mail: mailNow, ok: okNow, tasks, tasksOk,
      absentPassed: absent, absentPlanned: id === 'mk9' ? 3 : 0, today,
      // Отсутствия с заместителем (core_user_absences.substitute_id). Без заместителя прибыль не делится
      absences: id === 'mk17' ? [{ from: '08', to: '11', sub: 'mk15' }] : id === 'mk18' ? [{ from: '14', to: '14', sub: null }] : [] });
  });
  USERS.push({ id: 'rop1', name: 'Дорофеев Максим', role: 'sales_head', dept: 'd1' });
  USERS.push({ id: 'rop2', name: 'Яковлева Ирина', role: 'sales_head', dept: 'd2' });

  // Мотивация: версии по месяцам, общие для всех отделов. Меняет РОП; новая версия действует с 1-го числа.
  const MOTIVATION = {
    '2026-12': { status: 'active', by: 'Дорофеев Максим (РОП)', at: '28.11.2026',
      salary: 34482.75, cap: 1000000, ndfl: 0.13, ins: 0.302, showForecast: true,
      sla: { threshold: 0.85, cutPct: 0.01, cutMin: 300, minMail: 30 },
      single: { on: true, share: 0.3, maxDrop: 0 },
      // Замещение: прибыль счёта, закрытого во время отсутствия МК, делится между основным и замещающим
      subst: { mainShare: 0.5 },
      matrix: [[1500000, 0.024], [2500000, 0.025], [4000000, 0.026], [7000000, 0.027], [10000000, 0.028], [15000000, 0.03], [20000000, 0.032]],
      // Вероятность оплаты отправленного счёта: конверсия клиента (сглаженная) × поправки
      prob: { prior: 0.35, priorWeight: 5, vip: 1.2, pk: 1.15, opened: 1.1, age14: 0.7, age30: 0.4, max: 0.95, high: 0.6, low: 0.3 } },
  };

  window.DEMO = { TODAY, MONTH, DEPTS, ROLES, USERS, MOTIVATION };
})();
