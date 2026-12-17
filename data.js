/* Демо-данные прототипа. Люди, клиенты, счета и суммы выдуманы. */
(function () {
  // Детерминированный генератор, чтобы демо было одинаковым у всех
  let seed = 20261217;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  const TODAY = '2026-12-17';
  const MONTH = { key: '2026-12', title: 'Декабрь 2026', workDays: 22, passedDays: 13, // рабочих дней в месяце / прошло с учётом сегодня
    days: ['01', '02', '03', '04', '07', '08', '09', '10', '11', '14', '15', '16', '17', '18', '21', '22', '23', '24', '25', '28', '29', '30'] };

  const DEPTS = { d1: 'Отдел продаж 1', d2: 'Отдел продаж 2' };
  const ROLES = { communicator: 'Коммуникатор', sales_head: 'РОП', director: 'Директор по продажам' };

  // Профиль МК: прибыль за месяц (прогноз декабря, ₽), писем, доля вовремя, фокус, отсутствия
  const P = [
    ['Мельникова Ольга', 6270000, 1410, 0.62, 0.88, 'd1'], ['Савченко Игорь', 5530000, 1790, 0.95, 0.91, 'd1'],
    ['Белова Кира', 5290000, 2080, 0.92, 0.83, 'd2'], ['Орлов Тимур', 5160000, 1070, 0.51, 0.79, 'd1'],
    ['Гусева Дина', 4180000, 1020, 0.74, 0.86, 'd2'], ['Ковалёва Марина', 4110000, 820, 0.94, 0.9, 'd1'],
    ['Лапин Степан', 3180000, 1220, 0.56, 0.84, 'd2'], ['Егоров Глеб', 3120000, 1590, 0.99, 0.95, 'd1'],
    ['Никитина Вера', 2710000, 1170, 0.85, 0.87, 'd2'], ['Фомин Артём', 2550000, 1320, 0.64, 0.81, 'd1'],
    ['Захарова Ника', 2280000, 1630, 0.95, 0.9, 'd2'], ['Тарасов Ильдар', 2020000, 1120, 0.82, 0.92, 'd1'],
    ['Семёнов Павел', 2000000, 1530, 0.89, 0.86, 'd2'], ['Рябов Виктор', 1960000, 570, 0.47, 0.74, 'd1'],
    ['Кузьмина Нина', 1630000, 1110, 0.9, 0.88, 'd2'], ['Миронова Лада', 1480000, 860, 0.93, 0.89, 'd1'],
    ['Хасанова Регина', 1460000, 190, 0.29, 0.7, 'd2'], ['Громова Анна', 960000, 500, 0.77, 0.85, 'd1'],
    ['Исаева Гуля', 940000, 830, 0.59, 0.8, 'd2'], ['Панова Лиза', 850000, 620, 0.51, 0.83, 'd1'],
  ];
  const CLIENTS = ['ТехноСталь', 'ПромАрматура', 'Северный завод', 'ЭнергоМонтаж', 'Уралхиммаш', 'ГидроСервис', 'НПО Вектор', 'Балтийская верфь', 'КамаТранс', 'Сибнефтемаш', 'ТеплоКом', 'АгроТехСнаб', 'Волга-Пласт', 'ДонМеталл', 'Ростех-Ресурс', 'СтройИнвест', 'Химпром-Юг', 'Металлист', 'ЛенЭлектро', 'ВодоКанал-Сервис'];

  const USERS = [];
  P.forEach(([name, monthProfit, mail, sla, focus, dept], i) => {
    const id = 'mk' + (i + 1);
    const f = MONTH.passedDays / MONTH.workDays;
    // Оплаченные счета с начала месяца: сумма ≈ прибыль × доля прошедших дней
    let left = monthProfit * f * (0.9 + rnd() * 0.2);
    const invoices = [];
    let n = 0;
    // У mk4 одна крупная сделка — на ней показываем защиту; у mk2 две крупные — защита не срабатывает
    if (id === 'mk4') { invoices.push(mkInv(id, n++, Math.round(left * 0.52))); left *= 0.48; }
    if (id === 'mk2') { left = 3800000; invoices.push(mkInv(id, n++, 1216000)); invoices.push(mkInv(id, n++, 1140000)); left -= 2356000; }
    while (left > 15000) {
      const p = Math.min(left, Math.round((12000 + rnd() ** 2.2 * 260000) / 100) * 100);
      invoices.push(mkInv(id, n++, p)); left -= p;
    }
    // Отправлены и не оплачены — «в работе»
    const pending = [];
    const pc = 3 + Math.floor(rnd() * 8);
    for (let k = 0; k < pc; k++) pending.push(mkInv(id, 100 + k, Math.round((15000 + rnd() ** 2 * 220000) / 100) * 100, true));
    const mailNow = Math.round(mail * f), okNow = Math.round(mailNow * sla);
    const absent = id === 'mk17' ? 4 : id === 'mk18' ? 1 : 0; // отпуск / отгул в прошедших днях
    USERS.push({ id, name, role: 'communicator', dept, invoices, pending, mail: mailNow, ok: okNow,
      focusTasks: Math.round(60 + rnd() * 80), focus, absentPassed: absent, absentPlanned: id === 'mk9' ? 3 : 0,
      today: { mail: 20 + Math.floor(rnd() * 70), ok: 0 } });
    const t = USERS[USERS.length - 1].today; t.ok = Math.round(t.mail * Math.min(1, sla + (rnd() - 0.5) * 0.15));
  });
  USERS.push({ id: 'rop1', name: 'Дорофеев Максим', role: 'sales_head', dept: 'd1' });
  USERS.push({ id: 'rop2', name: 'Яковлева Ирина', role: 'sales_head', dept: 'd2' });
  USERS.push({ id: 'dir1', name: 'Сорокин Андрей', role: 'director' });

  function mkInv(mk, k, profit, pending) {
    const dayIdx = pending ? MONTH.passedDays - 1 - Math.floor(rnd() * 4) : Math.floor(rnd() * MONTH.passedDays);
    const margin = 0.12 + rnd() * 0.22;
    return { no: `С-2612-${String(1000 + Math.floor(rnd() * 8999))}`, client: pick(CLIENTS), profit,
      amount: Math.round(profit / margin / 100) * 100, day: MONTH.days[Math.max(0, dayIdx)] };
  }

  // Мотивация: версии по месяцам. Меняет директор по продажам; новая версия действует с 1-го числа.
  const MOTIVATION = {
    '2026-12': { status: 'active', by: 'Сорокин Андрей', at: '28.11.2026',
      salary: 34482.75, cap: 1000000, ndfl: 0.13,
      sla: { threshold: 0.85, cutPct: 0.01, cutMin: 300, minMail: 30 },
      focus: { threshold: 0.85, cutPct: 0.01, cutMin: 300 },
      single: { on: true, share: 0.3, maxDrop: 0 },
      matrix: [[1500000, 0.024], [2500000, 0.025], [4000000, 0.026], [7000000, 0.027], [10000000, 0.028], [15000000, 0.03], [20000000, 0.032]] },
  };

  window.DEMO = { TODAY, MONTH, DEPTS, ROLES, USERS, MOTIVATION };
})();
