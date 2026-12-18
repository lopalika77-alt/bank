const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const toast = $("#toast");
let toastTimer;
const sidebar = $("#sidebarPanel");
const menuButton = $("#menuButton");
const sidebarBackdrop = $("#sidebarBackdrop");
const mobileSidebarQuery = window.matchMedia("(max-width: 900px)");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let workflowMode = null;

function setupScrollReveals() {
  if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) return;
  const revealTargets = $$(".view > :not(.mobile-nav)");
  if (!revealTargets.length) return;

  document.body.classList.add("scroll-reveal-ready");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -32px 0px" });

  revealTargets.forEach((element, index) => {
    element.classList.add("scroll-reveal");
    element.style.setProperty("--reveal-delay", `${(index % 3) * 80}ms`);
    observer.observe(element);
  });
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion.matches ? "auto" : "smooth" });
}

setupScrollReveals();

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

function openDialog(title, fields, submitText = "Продолжить") {
  workflowMode = null;
  $("#actionDialog").dataset.workflow = "";
  $("#dialogTitle").textContent = title;
  $("#dialogSubmit").textContent = submitText;
  $("#dialogSubmit").hidden = false;
  $("#dialogFields").innerHTML = fields;
  $("#actionDialog").showModal();
}

const demoTransactions = [
  { id: "spotify", date: "2026-12-17", time: "10:42", merchant: "Spotify Premium", type: "Подписка", amount: -10.99, category: "subscriptions" },
  { id: "maria", date: "2026-12-16", time: "18:30", merchant: "Мария Иванова", type: "Входящий перевод", amount: 850, category: "transfer" },
  { id: "coffee", date: "2026-12-14", time: "09:12", merchant: "Artisan Coffee", type: "Кафе", amount: -8.4, category: "food" },
  { id: "market", date: "2026-12-13", time: "16:22", merchant: "Samara Market", type: "Покупки", amount: -126.8, category: "shopping" },
  { id: "metro", date: "2026-12-05", time: "08:14", merchant: "Nova Transit", type: "Транспорт", amount: -2.5, category: "transport" },
  { id: "utilities", date: "2026-12-03", time: "12:06", merchant: "Городские услуги", type: "Счёт", amount: -74.2, category: "bills" },
  { id: "bookshop", date: "2026-11-28", time: "15:51", merchant: "North Books", type: "Покупки", amount: -34.2, category: "shopping" },
  { id: "alex", date: "2026-11-14", time: "11:20", merchant: "Алексей Смирнов", type: "Входящий перевод", amount: 220, category: "transfer" },
  { id: "dinner", date: "2026-10-30", time: "20:05", merchant: "Juniper Kitchen", type: "Ресторан", amount: -56.75, category: "food" }
];
const balanceHistory = [
  { date: "2026-12-11", balance: 23976.69 },
  { date: "2026-12-12", balance: 23976.69 },
  { date: "2026-12-13", balance: 23849.89 },
  { date: "2026-12-14", balance: 23841.49 },
  { date: "2026-12-15", balance: 23841.49 },
  { date: "2026-12-16", balance: 24691.49 },
  { date: "2026-12-17", balance: 24680.50 }
];
let selectedBalanceDay = balanceHistory.length - 1;
let balanceHidden = false;
const disputeReasons = {
  goods: "Товар или услуга не получены",
  amount: "Сумма списана неверно",
  unknown: "Не узнаю эту операцию",
  duplicate: "Повторное списание",
  other: "Другая причина"
};
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

function formatDemoCurrency(value) {
  return `$${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function updateBalanceSelection(index) {
  selectedBalanceDay = Math.max(0, Math.min(index, balanceHistory.length - 1));
  const point = balanceHistory[selectedBalanceDay];
  const previousBalance = balanceHistory[Math.max(0, selectedBalanceDay - 1)].balance;
  const dailyTransactions = demoTransactions.filter((transaction) => transaction.date === point.date);
  const income = dailyTransactions.reduce((sum, transaction) => sum + Math.max(transaction.amount, 0), 0);
  const expenses = dailyTransactions.reduce((sum, transaction) => sum + Math.max(-transaction.amount, 0), 0);
  const x = 12 + selectedBalanceDay * (676 / (balanceHistory.length - 1));
  const balances = balanceHistory.map((entry) => entry.balance);
  const minBalance = Math.min(...balances) - 40;
  const maxBalance = Math.max(...balances) + 60;
  const y = 154 - ((point.balance - minBalance) / (maxBalance - minBalance)) * 112;
  const svg = $("#balanceChart");
  const balanceLabel = balanceHidden ? "скрыт" : formatDemoCurrency(point.balance);

  $("#chartPoint").setAttribute("cx", String(x));
  $("#chartPoint").setAttribute("cy", String(y));
  $("#chartPoint").setAttribute("aria-valuenow", String(selectedBalanceDay));
  $("#chartPoint").setAttribute("aria-valuetext", `${new Date(`${point.date}T12:00:00`).toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })}, баланс ${balanceLabel}`);
  $("#chartGuide").setAttribute("x1", String(x));
  $("#chartGuide").setAttribute("x2", String(x));
  $(".balance-line h2").textContent = balanceHidden ? "$••••••" : balanceLabel;

  const readout = $("#chartReadout");
  readout.innerHTML = `<strong>${new Date(`${point.date}T12:00:00`).toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })}</strong><span>Баланс: ${balanceLabel}</span><small>${income ? `Поступления: ${formatDemoCurrency(income)}` : ""}${income && expenses ? " · " : ""}${expenses ? `Расходы: ${formatDemoCurrency(expenses)}` : ""}${!income && !expenses ? "Операций нет" : ""} · Изменение: ${point.balance - previousBalance >= 0 ? "+" : "−"}${formatDemoCurrency(point.balance - previousBalance)}</small>`;

  const coordinates = balanceHistory.map((entry, pointIndex) => {
    const pointX = 12 + pointIndex * (676 / (balanceHistory.length - 1));
    const pointY = 154 - ((entry.balance - minBalance) / (maxBalance - minBalance)) * 112;
    return [pointX, pointY];
  });
  const linePath = coordinates.map(([pointX, pointY], pointIndex) => `${pointIndex ? "L" : "M"}${pointX} ${pointY}`).join(" ");
  $("#balanceLine").setAttribute("d", linePath);
  $("#balanceArea").setAttribute("d", `${linePath} L${coordinates[coordinates.length - 1][0]} 180 L${coordinates[0][0]} 180 Z`);
  svg.dataset.selectedIndex = String(selectedBalanceDay);
}

$("#chartDays").innerHTML = balanceHistory.map((entry) => `<span>${new Date(`${entry.date}T12:00:00`).toLocaleDateString("ru-RU", { weekday: "short" }).replace(".", "")}</span>`).join("");
const balanceChart = $("#balanceChart");
const chartPoint = $("#chartPoint");
let chartDragging = false;
balanceChart.addEventListener("pointerdown", (event) => {
  chartDragging = true;
  balanceChart.setPointerCapture(event.pointerId);
  chartPoint.focus({ preventScroll: true });
  const bounds = balanceChart.getBoundingClientRect();
  const position = ((event.clientX - bounds.left) / bounds.width) * 700;
  updateBalanceSelection(Math.round(((position - 12) / 676) * (balanceHistory.length - 1)));
});
balanceChart.addEventListener("pointermove", (event) => {
  if (!chartDragging) return;
  const bounds = balanceChart.getBoundingClientRect();
  const position = ((event.clientX - bounds.left) / bounds.width) * 700;
  updateBalanceSelection(Math.round(((position - 12) / 676) * (balanceHistory.length - 1)));
});
balanceChart.addEventListener("pointerup", () => { chartDragging = false; });
balanceChart.addEventListener("pointercancel", () => { chartDragging = false; });
chartPoint.addEventListener("keydown", (event) => {
  let nextIndex = selectedBalanceDay;
  if (event.key === "ArrowLeft" || event.key === "ArrowDown") nextIndex -= 1;
  else if (event.key === "ArrowRight" || event.key === "ArrowUp") nextIndex += 1;
  else if (event.key === "Home") nextIndex = 0;
  else if (event.key === "End") nextIndex = balanceHistory.length - 1;
  else return;
  event.preventDefault();
  updateBalanceSelection(nextIndex);
});
updateBalanceSelection(selectedBalanceDay);

function openWorkflowDialog(title, content, mode, submitText) {
  workflowMode = mode;
  $("#actionDialog").dataset.workflow = mode;
  $("#dialogTitle").textContent = title;
  $("#dialogFields").innerHTML = content;
  $("#dialogSubmit").hidden = !submitText;
  if (submitText) $("#dialogSubmit").textContent = submitText;
  $("#actionDialog").showModal();
}

function getDemoDisputes() {
  const stored = JSON.parse(localStorage.getItem("novaDemoDisputes") || "[]");
  if (!Array.isArray(stored)) throw new TypeError("Сохранённые обращения имеют неверный формат.");
  return stored;
}

function renderDisputes(latest = null) {
  let disputes;
  try {
    disputes = getDemoDisputes();
  } catch (error) {
    console.error("Не удалось загрузить демо-обращения.", error);
    showToast("Не удалось загрузить обращения в этом браузере");
    return;
  }
  const latestNotice = latest
    ? `<div class="workflow-confirmation" role="status"><strong>Демо-обращение сохранено локально</strong><span>Статус: Демо — сохранено в этом браузере</span><small>Номер ${escapeHTML(latest.reference)}</small></div>`
    : "";
  const items = disputes.length
    ? `<ul class="dispute-list">${disputes.slice().reverse().map((dispute) => `<li><div><strong>${escapeHTML(dispute.merchant)} · демо</strong><small>${escapeHTML(dispute.date)} · ${escapeHTML(dispute.reason)}${dispute.comment ? `<br />${escapeHTML(dispute.comment)}` : ""}</small></div><span class="dispute-status">Демо · сохранено локально</span></li>`).join("")}</ul>`
    : `<p class="workflow-empty">Пока нет обращений. Откройте операцию и выберите причину оспаривания.</p>`;
  openWorkflowDialog("Обращения по операциям · демо", `<p class="demo-notice">Демо-данные. Обращения сохраняются только в этом браузере; они не отправляются и не рассматриваются банком.</p>${latestNotice}<div class="workflow-list-heading"><strong>История демо-обращений</strong><span>${disputes.length}</span></div>${items}`, "disputes");
}

function renderAllTransactions() {
  const items = demoTransactions.map((transaction) => {
    const amount = `${transaction.amount > 0 ? "+" : "−"}$${Math.abs(transaction.amount).toFixed(2)}`;
    return `<button class="history-transaction" type="button" data-transaction="${escapeHTML(transaction.id)}" aria-label="Детали демонстрационной операции: ${escapeHTML(transaction.merchant)}, ${escapeHTML(amount)}"><span><strong>${escapeHTML(transaction.merchant)}</strong><small>${escapeHTML(transaction.type)} · ${escapeHTML(transaction.date)}, ${escapeHTML(transaction.time)}</small></span><b class="${transaction.amount > 0 ? "income" : ""}">${escapeHTML(amount)}</b></button>`;
  }).join("");
  openWorkflowDialog("Все операции", `<p class="demo-notice">Полная история демонстрационных операций. Нажмите на операцию, чтобы открыть детали и демо-оспаривание.</p><div class="history-transaction-list">${items}</div>`, "all-transactions");
}

function openTransactionDetails(transactionId) {
  const transaction = demoTransactions.find((item) => item.id === transactionId);
  if (!transaction) return;
  const date = new Date(`${transaction.date}T00:00:00`).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  const amount = `${transaction.amount > 0 ? "+" : "−"}$${Math.abs(transaction.amount).toFixed(2)}`;
  const content = `<div class="transaction-detail">
    <p class="demo-notice">Демонстрационная операция — детали не подтверждают движение средств.</p>
    <dl><div><dt>Контрагент</dt><dd>${escapeHTML(transaction.merchant)}</dd></div><div><dt>Тип операции</dt><dd>${escapeHTML(transaction.type)}</dd></div><div><dt>Дата и время</dt><dd>${escapeHTML(date)} · ${escapeHTML(transaction.time)}</dd></div><div><dt>Сумма</dt><dd class="detail-amount ${transaction.amount > 0 ? "income" : ""}">${escapeHTML(amount)}</dd></div><div><dt>Номер демо-операции</dt><dd>${escapeHTML(`NV-${transaction.id.toUpperCase()}-2612`)}</dd></div></dl>
    <button class="dialog-submit" type="button" data-workflow="dispute" data-transaction-id="${escapeHTML(transaction.id)}">Оспорить операцию</button>
  </div>`;
  openWorkflowDialog("Детали операции", content, "transaction-details");
}

function openDisputeForm(transactionId) {
  const transaction = demoTransactions.find((item) => item.id === transactionId);
  if (!transaction) return;
  const amount = `${transaction.amount > 0 ? "+" : "−"}$${Math.abs(transaction.amount).toFixed(2)}`;
  const content = `<p class="demo-notice">Демо-действие: обращение сохранится только в этом браузере и не будет отправлено или рассмотрено банком.</p>
    <input type="hidden" name="disputeTransaction" value="${escapeHTML(transaction.id)}" />
    <div class="selected-transaction"><strong>${escapeHTML(transaction.merchant)}</strong><span>${escapeHTML(transaction.date)} · ${escapeHTML(amount)}</span></div>
    <div class="dialog-field"><label for="disputeReason">Причина оспаривания <span aria-hidden="true">*</span></label><select id="disputeReason" name="disputeReason" required><option value="" selected disabled>Выберите причину</option><option value="goods">Товар или услуга не получены</option><option value="amount">Сумма списана неверно</option><option value="unknown">Не узнаю эту операцию</option><option value="duplicate">Повторное списание</option><option value="other">Другая причина</option></select></div>
    <div class="dialog-field"><label for="disputeComment">Комментарий <span>(необязательно)</span></label><textarea id="disputeComment" name="disputeComment" rows="3" maxlength="400" placeholder="Добавьте подробности, если нужно"></textarea></div>`;
  openWorkflowDialog("Оспаривание операции", content, "dispute", "Сохранить демо-обращение");
  $("#disputeReason").focus();
}

function saveDispute() {
  const transactionId = $("#dialogFields").querySelector("[name='disputeTransaction']")?.value;
  const selectedTransaction = demoTransactions.find((item) => item.id === transactionId);
  const reason = $("#dialogFields").querySelector("[name='disputeReason']").value;
  if (!selectedTransaction || !disputeReasons[reason]) return;
  const dispute = {
    reference: `ND-${Date.now().toString(36).toUpperCase()}`,
    transactionId: selectedTransaction.id,
    merchant: selectedTransaction.merchant,
    date: selectedTransaction.date,
    reason: disputeReasons[reason],
    comment: $("#dialogFields").querySelector("[name='disputeComment']").value.trim(),
    status: "Демо — сохранено локально",
    createdAt: new Date().toISOString()
  };
  try {
    const disputes = getDemoDisputes();
    disputes.push(dispute);
    localStorage.setItem("novaDemoDisputes", JSON.stringify(disputes));
  } catch (error) {
    console.error("Не удалось сохранить демо-обращение.", error);
    showToast("Не удалось сохранить обращение в этом браузере");
    return;
  }
  renderDisputes(dispute);
  showToast("Демо-обращение сохранено");
}

function updateStatementResults() {
  const from = $("#statementFrom");
  const to = $("#statementTo");
  const result = $("#statementResults");
  const download = $("#statementDownload");
  if (!from || !to || !result || !download) return [];
  const validRange = from.value && to.value && from.value <= to.value;
  if (!validRange) {
    result.innerHTML = `<p class="workflow-empty" role="status">${from.value && to.value ? "Дата окончания должна быть не раньше даты начала." : "Выберите обе даты периода."}</p>`;
    download.disabled = true;
    return [];
  }
  const matching = demoTransactions.filter((transaction) => transaction.date >= from.value && transaction.date <= to.value);
  result.innerHTML = matching.length
    ? `<p class="statement-summary" role="status">Найдено демо-операций: <strong>${matching.length}</strong></p><div class="statement-table-wrap"><table class="statement-table"><thead><tr><th scope="col">Дата</th><th scope="col">Операция</th><th scope="col">Сумма</th></tr></thead><tbody>${matching.map((transaction) => `<tr><td>${escapeHTML(transaction.date)}</td><td><button class="statement-operation" type="button" data-transaction="${escapeHTML(transaction.id)}" aria-label="Детали демонстрационной операции: ${escapeHTML(transaction.merchant)}">${escapeHTML(transaction.merchant)}</button><small>${escapeHTML(transaction.type)}</small></td><td class="${transaction.amount > 0 ? "income" : ""}">${transaction.amount > 0 ? "+" : "−"}$${Math.abs(transaction.amount).toFixed(2)}</td></tr>`).join("")}</tbody></table></div>`
    : `<p class="workflow-empty" role="status">За этот период демонстрационных операций нет.</p>`;
  download.disabled = matching.length === 0;
  return matching;
}

function openStatement() {
  openWorkflowDialog("Демо-выписка", `<p class="demo-notice"><strong>Демо — не официальный документ.</strong> Используются только тестовые операции. Нажмите на операцию, чтобы открыть её детали; выписка не подтверждает движение средств.</p>
    <div class="statement-period"><div class="dialog-field"><label for="statementFrom">С даты</label><input id="statementFrom" name="statementFrom" type="date" value="2026-12-01" required /></div><div class="dialog-field"><label for="statementTo">По дату</label><input id="statementTo" name="statementTo" type="date" value="2026-12-17" required /></div></div>
    <div id="statementResults" aria-live="polite"></div><button class="dialog-submit" id="statementDownload" type="button">Скачать демо-CSV</button>`, "statement");
  updateStatementResults();
}

function downloadStatement() {
  const matching = updateStatementResults();
  if (!matching.length) return;
  const rows = [
    ["ДЕМО — НЕ ОФИЦИАЛЬНЫЙ ДОКУМЕНТ", "", "", "", ""],
    ["Демонстрационная выписка Nova. Не является официальным документом.", "", "", "", ""],
    ["Дата", "Время", "Операция", "Тип", "Сумма USD"],
    ...matching.map((transaction) => [transaction.date, transaction.time, transaction.merchant, transaction.type, transaction.amount.toFixed(2)])
  ];
  const csv = `\uFEFF${rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\r\n")}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `nova-demo-statement-${$("#statementFrom").value}_${$("#statementTo").value}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("Демо-выписка скачана");
}

const field = (label, name, type = "text", placeholder = "", value = "") =>
  `<div class="dialog-field"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="${type}" placeholder="${placeholder}" value="${value}" required /></div>`;

const actions = {
  transfer: () => openDialog("Перевод · демо", field("Контрагент", "counterparty", "text", "Имя или номер карты") + field("Сумма", "amount", "number", "0.00", ""), "Отправить демо-перевод"),
  topup: () => openDialog("Пополнение счёта", field("Сумма", "amount", "number", "0.00") + field("С карты", "source", "text", "•••• 8426"), "Пополнить"),
  exchange: () => openDialog("Обмен валют", field("Сумма в USD", "amount", "number", "100") + field("Получить валюту", "currency", "text", "EUR"), "Обменять"),
  bills: () => openDialog("Оплата счёта", field("Организация", "provider", "text", "ЖКХ") + field("Номер лицевого счёта", "account", "text", "") + field("Сумма", "amount", "number", "0.00"), "Оплатить"),
  support: () => openDialog("Поддержка Nova", field("Опишите проблему", "message", "text", "Что случилось?"), "Отправить"),
  profile: () => showToast("Демо-профиль открыт"),
  cardmenu: () => showToast("Настройки карты"),
  allTransactions: renderAllTransactions,
  statement: openStatement,
  disputes: () => renderDisputes(),
  allCampaigns: () => showToast("Все материалы доступны в демо-версии"),
  insight: () => {
    const subscriptions = $('.service-directory-grid [data-view="subscriptions"]');
    if (subscriptions) subscriptions.click();
    else showToast("Раздел демо-подписок не найден");
  },
  newTemplate: () => openDialog("Новый шаблон", field("Название", "name", "text", "Например: аренда") + field("Контрагент", "counterparty", "text", "") + field("Сумма", "amount", "number", "0.00"), "Сохранить демо-шаблон"),
  newGoal: () => openDialog("Новая цель", field("Название цели", "goalName", "text", "Например: Новый ноутбук") + field("Нужная сумма", "goalAmount", "number", "1000") + field("Срок", "goalDate", "date"), "Создать"),
  addToGoal: () => openDialog("Пополнить цель", field("Сумма пополнения", "amount", "number", "100") + field("Со счёта", "source", "text", "Основной счёт"), "Пополнить"),
  goalSettings: () => openDialog("Настройки цели", field("Ежемесячное пополнение", "monthly", "number", "437") + field("Целевая дата", "goalDate", "date"), "Сохранить"),
  cashback: () => showToast("Предложения кэшбэка открыты"),
  cashbackWithdraw: () => openDialog("Вывести кэшбэк", field("Сумма", "amount", "number", "186.40") + field("На карту", "card", "text", "•••• 8426"), "Вывести"),
  qr: () => openDialog("Оплата по QR", field("Сумма", "amount", "number", "0.00") + field("Комментарий", "comment", "text", "За услуги"), "Создать код"),
  contacts: () => openDialog("Выбрать контрагента", field("Контрагент", "counterparty", "text", "Имя или номер карты", "Мария Иванова"), "Продолжить"),
  inviteFamily: () => openDialog("Пригласить в семейный счёт", field("Имя участника", "member", "text", "") + field("Email или телефон", "contact", "text", "") + field("Месячный лимит", "limit", "number", "500"), "Отправить приглашение"),
  familyMember: () => openDialog("Управление участником", field("Роль", "role", "text", "Участник") + field("Месячный лимит", "limit", "number", "500"), "Сохранить"),
  familyLimit: () => openDialog("Семейный лимит", field("Лимит на месяц", "limit", "number", "2000"), "Сохранить"),
  openDeposit: () => openDialog("Открыть вклад", field("Сумма вклада", "amount", "number", "10000") + field("Срок в месяцах", "term", "number", "12"), "Открыть демо-вклад"),
  invest: () => openDialog("Инвестиционная заявка", field("Актив", "asset", "text", "AAPL") + field("Сумма", "amount", "number", "500"), "Разместить демо-заявку"),
  buyInsurance: () => openDialog("Демо-расчёт страхового предложения", `<p class="demo-notice">Условный демонстрационный пример: расчёт не оформляет полис и не подтверждает наличие страховой защиты.</p>` + field("Тип защиты", "insuranceType", "text", "Путешествия") + field("Страховая сумма", "coverage", "number", "10000"), "Показать демо-расчёт"),
  claim: () => openDialog("Демо-сценарий страхового случая", `<p class="demo-notice">Демонстрационная форма. Данные не отправляются и не являются заявлением по реальному страховому случаю.</p>` + field("Тип события", "event", "text", "Лечение") + field("Дата события", "date", "date") + field("Сумма убытка", "amount", "number", "0"), "Показать демо-результат"),
  creditPay: () => openDialog("Погашение кредита", field("Сумма платежа", "amount", "number", "820.40"), "Подтвердить"),
  creditIncrease: () => openDialog("Повышение кредитного лимита", field("Новый лимит", "limit", "number", "30000"), "Отправить заявку"),
  setupTravel: () => openDialog("Настроить поездку", field("Страна или регион", "destination", "text", "Турция") + field("Дата начала", "startDate", "date") + field("Дата окончания", "endDate", "date"), "Активировать"),
  travelRates: () => showToast("Курс EUR: 1.08 USD"),
  travelCard: () => openDialog("Настройки зарубежной карты", field("Страна", "country", "text", "Турция") + field("Дневной лимит", "limit", "number", "1000"), "Сохранить"),
  travelInsurance: () => openDialog("Страховка путешествий", field("Страна", "country", "text", "Турция") + field("Длительность в днях", "days", "number", "14"), "Рассчитать"),
  appDownload: () => showToast("Мобильное приложение пока представлено как демо-концепт"),
  about: () => showToast("Раздел Nova Bank — демонстрационный макет"),
  legal: () => showToast("Документы в этой демо-версии не подключены")
};

function setSidebarOpen(open, returnFocus = true) {
  const isOpen = mobileSidebarQuery.matches && open;
  sidebar.classList.toggle("open", isOpen);
  sidebarBackdrop.hidden = !isOpen;
  sidebarBackdrop.classList.toggle("open", isOpen);
  document.body.classList.toggle("sidebar-open", isOpen);
  menuButton.setAttribute("aria-expanded", String(isOpen));

  if (mobileSidebarQuery.matches) {
    sidebar.inert = !isOpen;
    sidebar.setAttribute("aria-hidden", String(!isOpen));
  } else {
    sidebar.inert = false;
    sidebar.removeAttribute("aria-hidden");
  }

  if (isOpen) {
    requestAnimationFrame(() => {
      $("#sidebarClose").focus();
      $(".side-nav .nav-item.active")?.scrollIntoView({ block: "nearest" });
    });
  } else if (returnFocus && mobileSidebarQuery.matches) {
    menuButton.focus();
  }
}

function syncSidebarMode() {
  setSidebarOpen(false, false);
}

syncSidebarMode();
mobileSidebarQuery.addEventListener("change", syncSidebarMode);

$$("[data-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = actions[button.dataset.action];
    if (action) action();
    if (mobileSidebarQuery.matches && sidebar.classList.contains("open")) {
      setSidebarOpen(false, !$("#actionDialog").open);
    }
  });
});

$$("[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    const viewName = button.dataset.view;
    const primaryViews = ["overview", "analytics", "cards", "payments", "services"];
    const activeNavigation = primaryViews.includes(viewName) ? viewName : "services";
    $$(".side-nav [data-view], .mobile-nav [data-view]").forEach((item) => {
      const active = item.dataset.view === activeNavigation;
      item.classList.toggle("active", active);
      if (active) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
    $$(".view").forEach((view) => view.classList.remove("active"));
    $("#" + viewName).classList.add("active");
    const titles = { overview: "Доброе утро, Алексей", analytics: "Финансовая аналитика", cards: "Мои карты", payments: "Платежи", goals: "Цели накоплений", subscriptions: "Подписки", cashback: "Кэшбэк", family: "Семейный счёт", deposits: "Вклады и накопления", investments: "Инвестиции", insurance: "Страхование", credit: "Кредитные продукты", travel: "Путешествия", services: "Все сервисы" };
    $("#pageTitle").textContent = titles[viewName];
    setSidebarOpen(false, false);
    $("#pageTitle").focus({ preventScroll: true });
    scrollToTop();
  });
});

$$("[data-jump]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = button.dataset.jump;
    const view = $("#" + target);
    if (!view) return;
    $$(`[data-view="${target}"]`)[0]?.click();
    scrollToTop();
  });
});

$("#actionForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  if (workflowMode === "dispute") {
    saveDispute();
    return;
  }
  $("#actionDialog").close("confirm");
});

$("#dialogFields").addEventListener("click", (event) => {
  const action = event.target.closest("[data-workflow]");
  if (action?.dataset.workflow === "dispute") openDisputeForm(action.dataset.transactionId);
  if (event.target.closest("#statementDownload")) downloadStatement();
  const transaction = event.target.closest("[data-transaction]");
  if (transaction) openTransactionDetails(transaction.dataset.transaction);
});
$("#dialogFields").addEventListener("input", (event) => {
  if (event.target.matches("#statementFrom, #statementTo")) updateStatementResults();
});
$("#dialogFields").addEventListener("change", (event) => {
  if (event.target.matches("#statementFrom, #statementTo")) updateStatementResults();
});

$("#actionDialog").addEventListener("close", () => {
  if (workflowMode) return;
  if ($("#actionDialog").returnValue !== "confirm") return;
  const title = $("#dialogTitle").textContent;
  if (title === "Настроить поездку") {
    const destination = $("#dialogFields").querySelector("[name='destination']")?.value;
    const status = $("#travelStatus");
    if (status) status.textContent = `Демо · Поездка: ${destination || "не указана"}`;
    showToast("Демо-настройка поездки сохранена; реальная карта не изменена");
    return;
  }
  if (title === "Пополнить цель") {
    const amount = Number($("#dialogFields").querySelector("[name='amount']")?.value || 0);
    if (amount > 0) {
      const currentSaved = readGoalSaved();
      if (currentSaved === null) return;
      const saved = Math.min(currentSaved + amount, 3000);
      try {
        localStorage.setItem("novaGoalSaved", String(saved));
      } catch (error) {
        console.error("Не удалось сохранить демо-прогресс цели.", error);
        showToast("Не удалось сохранить прогресс цели в этом браузере");
        return;
      }
      updateGoal(saved);
      showToast(`Демо-цель пополнена на $${amount.toLocaleString("ru-RU")}`);
      return;
    }
  }
  if (title === "Новая цель") {
    showToast("Демо-сценарий завершён; новая цель не сохранена");
    return;
  }
  showToast("Демо-действие выполнено — реальная операция не отправлена");
});

$("#dialogClose").addEventListener("click", () => $("#actionDialog").close("cancel"));

function updateDepositReturn() {
  const amount = Number($("#depositAmount")?.value);
  const term = Number($("#depositTerm")?.value);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(term) || term <= 0) {
    if ($("#depositReturn")) $("#depositReturn").textContent = "—";
    return;
  }
  const result = amount * 0.084 * (term / 12);
  if ($("#depositReturn")) $("#depositReturn").textContent = `$${result.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
$("#depositAmount")?.addEventListener("input", updateDepositReturn);
$("#depositTerm")?.addEventListener("change", updateDepositReturn);

const calcAmount = $("#calcAmount");
const calcTerm = $("#calcTerm");
const calcRate = $("#calcRate");
const calcTabs = $$(".calc-tab");
let calcMode = "loan";

function formatCurrency(value, decimals = 2) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(value);
}

function paintRange(input) {
  const min = Number(input.min);
  const max = Number(input.max);
  const value = Number(input.value);
  const percent = max > min ? ((value - min) / (max - min)) * 100 : 0;
  input.style.background = `linear-gradient(90deg, var(--lime) 0%, var(--lime) ${percent}%, #303b3f ${percent}%, #303b3f 100%)`;
}

function updateMarketingCalculator() {
  if (!calcAmount || !calcTerm || !calcRate) return;
  const principal = Number(calcAmount.value);
  const months = Number(calcTerm.value);
  const annualRate = Number(calcRate.value);
  const valid = [principal, months, annualRate].every(Number.isFinite) && principal > 0 && months > 0 && annualRate >= 0;
  const result = $("#calcResult");
  const detail = $("#calcResultDetail");

  $("#calcAmountText").textContent = formatCurrency(principal, 0);
  $("#calcTermText").textContent = `${months} ${months === 1 ? "месяц" : months < 5 ? "месяца" : "месяцев"}`;
  $("#calcRateText").textContent = `${annualRate.toFixed(1)}%`;
  [calcAmount, calcTerm, calcRate].forEach(paintRange);

  if (!valid) {
    result.textContent = "—";
    detail.textContent = "Укажите корректные параметры";
    return;
  }

  const monthlyRate = annualRate / 1200;
  if (calcMode === "loan") {
    const monthlyPayment = monthlyRate === 0
      ? principal / months
      : principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months));
    const total = monthlyPayment * months;
    result.textContent = formatCurrency(monthlyPayment);
    detail.textContent = `Всего к выплате: ${formatCurrency(total)}`;
  } else {
    const total = principal * Math.pow(1 + monthlyRate, months);
    result.textContent = formatCurrency(total);
    detail.textContent = `Примерный доход: ${formatCurrency(total - principal)}`;
  }
}

function setCalculatorMode(mode) {
  calcMode = mode;
  calcTabs.forEach((tab) => {
    const active = tab.dataset.calcMode === mode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  $("#calcPanel").setAttribute("aria-labelledby", mode === "loan" ? "loanTab" : "depositTab");
  $("#calcResultLabel").textContent = mode === "loan" ? "Примерный платёж в месяц" : "Сумма к концу срока";
  $("#calcAction").textContent = mode === "loan" ? "Подробнее о кредите →" : "Подробнее о вкладе →";
  $("#calcAction").dataset.jump = mode === "loan" ? "credit" : "deposits";
  calcRate.value = mode === "loan" ? "13.9" : "8.4";
  updateMarketingCalculator();
}

calcTabs.forEach((tab) => tab.addEventListener("click", () => setCalculatorMode(tab.dataset.calcMode)));
[calcAmount, calcTerm, calcRate].forEach((input) => input?.addEventListener("input", updateMarketingCalculator));
updateMarketingCalculator();

const demoRatesInUsd = { USD: 1, EUR: 1.08, RUB: 0.011, GBP: 1.27 };
const fxAmount = $("#fxAmount");
const fxFrom = $("#fxFrom");
const fxTo = $("#fxTo");

function updateCurrencyConversion() {
  if (!fxAmount || !fxFrom || !fxTo) return;
  const amount = Number(fxAmount.value);
  const fromRate = demoRatesInUsd[fxFrom.value];
  const toRate = demoRatesInUsd[fxTo.value];
  if (!Number.isFinite(amount) || amount <= 0 || !fromRate || !toRate) {
    $("#fxResult").textContent = "—";
    $("#fxRate").textContent = "Введите сумму больше нуля";
    return;
  }
  const converted = amount * fromRate / toRate;
  const oneUnit = fromRate / toRate;
  if (!Number.isFinite(converted)) {
    $("#fxResult").textContent = "—";
    $("#fxRate").textContent = "Не удалось рассчитать сумму";
    return;
  }
  $("#fxResult").textContent = converted.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  $("#fxRate").textContent = `1 ${fxFrom.value} ≈ ${oneUnit.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 4 })} ${fxTo.value}`;
}

[fxAmount, fxFrom, fxTo].forEach((control) => {
  control?.addEventListener("input", updateCurrencyConversion);
  control?.addEventListener("change", updateCurrencyConversion);
});
$("#fxSwap")?.addEventListener("click", () => {
  const previousFrom = fxFrom.value;
  fxFrom.value = fxTo.value;
  fxTo.value = previousFrom;
  updateCurrencyConversion();
});
updateCurrencyConversion();

$$(".toggle").forEach((toggle) => {
  toggle.addEventListener("click", () => {
    toggle.classList.toggle("active");
    const enabled = toggle.classList.contains("active");
    toggle.setAttribute("aria-pressed", String(enabled));
    if (toggle.id !== "freezeCard") showToast("Демо-переключатель изменён; реальная услуга не затронута");
  });
});

function updateGoal(saved) {
  const percent = Math.min((saved / 3000) * 100, 100);
  const label = `$${saved.toLocaleString("ru-RU")}`;
  if ($("#goalSaved")) $("#goalSaved").textContent = label;
  if ($("#goalLarge")) $("#goalLarge").textContent = label;
  if ($("#goalProgress")) $("#goalProgress").style.width = `${percent}%`;
  if ($("#goalProgressLarge")) $("#goalProgressLarge").style.width = `${percent}%`;
}

function readGoalSaved() {
  let stored;
  try {
    stored = localStorage.getItem("novaGoalSaved");
  } catch (error) {
    console.error("Не удалось прочитать демо-прогресс цели.", error);
    showToast("Не удалось загрузить прогресс цели; показано демо-значение");
    return null;
  }
  if (stored === null) return 1250;
  const saved = Number(stored);
  if (!Number.isFinite(saved) || saved < 0) {
    console.error("Сохранённый демо-прогресс цели имеет неверное значение.");
    showToast("Не удалось загрузить прогресс цели; показано демо-значение");
    return null;
  }
  return Math.min(saved, 3000);
}

updateGoal(readGoalSaved() ?? 1250);

$$("[data-contact]").forEach((button) => {
  if (button.dataset.action === "qr") return;
  button.addEventListener("click", () => openDialog("Перевод · демо", field("Контрагент", "counterparty", "text", "Имя или номер карты", button.dataset.contact) + field("Сумма", "amount", "number", "0.00"), "Отправить демо-перевод"));
});

$("#freezeCard")?.addEventListener("click", () => {
  const frozen = $("#freezeCard").classList.contains("active");
  const label = frozen ? "Разморозить демо-карту" : "Заморозить демо-карту";
  $("#freezeCard").setAttribute("aria-label", label);
  $("#freezeCardLabel").textContent = label;
  $("#freezeCardStatus").textContent = frozen
    ? "Демо-состояние: карта отображается замороженной"
    : "Это демонстрация; реальная карта не меняется";
  showToast(frozen
    ? "Демо-карта показана замороженной; реальная карта не затронута"
    : "Демо-карта показана размороженной; реальная карта не затронута");
});

$("#balanceEye").addEventListener("click", () => {
  balanceHidden = !balanceHidden;
  updateBalanceSelection(selectedBalanceDay);
  $("#balanceEye").setAttribute("aria-label", balanceHidden ? "Показать демо-баланс" : "Скрыть демо-баланс");
  $("#balanceEye").setAttribute("aria-pressed", String(balanceHidden));
});

const searchOverlay = $("#searchOverlay");
$("#searchButton").addEventListener("click", () => {
  searchOverlay.classList.add("open");
  setTimeout(() => $("#searchInput").focus(), 100);
});
$("#closeSearch").addEventListener("click", () => searchOverlay.classList.remove("open"));
searchOverlay.addEventListener("click", (event) => {
  if (event.target === searchOverlay) searchOverlay.classList.remove("open");
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    searchOverlay.classList.remove("open");
    if (sidebar.classList.contains("open")) {
      event.preventDefault();
      setSidebarOpen(false);
    }
  }
  if (event.key === "Tab" && sidebar.classList.contains("open")) {
    const focusable = $$("a[href],button:not(:disabled),[tabindex]:not([tabindex='-1'])", sidebar)
      .filter((element) => element.getClientRects().length > 0);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchOverlay.classList.add("open");
    $("#searchInput").focus();
  }
});

$("#notificationButton").addEventListener("click", () => showToast("Новых уведомлений нет"));
menuButton.addEventListener("click", () => setSidebarOpen(!sidebar.classList.contains("open"), false));
$("#sidebarClose").addEventListener("click", () => setSidebarOpen(false));
sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));
$$(".transaction[data-transaction]").forEach((item) => item.addEventListener("click", () => openTransactionDetails(item.dataset.transaction)));
