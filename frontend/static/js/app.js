import { api, session } from './api.js';
import { esc, money, date, today, icon, brand, empty, button, heading, field, toast, message, bindForm, openForm } from './ui.js';
const root = document.querySelector('#app');
const modal = document.querySelector('#modal');
const params = new URLSearchParams(location.search);
const page = location.pathname.split('/').pop()?.replace('.html', '') || 'index';
const titles = { dashboard: 'Огляд бюджету', budgets: 'Мої бюджети', transactions: 'Транзакції', categories: 'Категорії', members: 'Учасники', 'add-transaction': 'Нова транзакція' };
let budgets = [];
let budget;
let categories = [];
let summary;
let members = [];
let transactions = { items: [], page: 1, page_size: 20, total: 0 };
const palette = ['#9bbd7b', '#e7c18d', '#91afbd', '#b4a6ca', '#c99888', '#8eb6a0', '#bfc88d', '#a8b5c2'];
function url(name, id = budget?.id) { return `/${name}.html${id ? `?id=${encodeURIComponent(id)}` : ''}`; }
function base() { if (!budget)
    throw new Error('Оберіть бюджет.'); return `/budgets/${encodeURIComponent(budget.id)}`; }
function owner() { return budget?.role === 'owner'; }
function shell(content) {
    const current = page === 'index' || page === 'add-transaction' ? 'dashboard' : page;
    const nav = [['dashboard', 'home', 'Огляд'], ['transactions', 'swap', 'Транзакції'], ['categories', 'tag', 'Категорії'], ['members', 'users', 'Учасники'], ['budgets', 'wallet', 'Мої бюджети']];
    root.innerHTML = `<aside class="sidebar">${brand()}<div class="budget-picker"><label for="budget-select">ВАШ ПРОСТІР</label><select id="budget-select" ${budgets.length ? '' : 'disabled'}>${budgets.length ? budgets.map(b => `<option value="${esc(b.id)}" ${b.id === budget?.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('') : '<option>Ще немає бюджетів</option>'}</select></div><div class="eyebrow">Керування фінансами</div><nav class="nav" aria-label="Головна навігація">${nav.filter(([name]) => budget || name === 'budgets').map(([name, glyph, title]) => `<a href="${url(name)}" class="${current === name ? 'active' : ''}" ${current === name ? 'aria-current="page"' : ''}>${icon(glyph)}${title}</a>`).join('')}</nav><div class="sidebar-bottom"><div class="side-note">${icon('leaf')}<strong>Разом — простіше.</strong><span class="muted">Плануйте витрати та досягайте більшого зі спільним бюджетом.</span></div><div class="profile"><span class="avatar">${esc(session.email()[0]?.toUpperCase())}</span><div class="identity"><strong>${esc(session.email())}</strong><small>Особистий кабінет</small></div><button class="icon-button" data-action="logout" aria-label="Вийти">${icon('logout')}</button></div></div></aside><div class="workspace"><header class="topbar"><div>Мій простір <span style="margin:0 12px;color:#c2c9c3">/</span> <strong>${titles[current] || 'Огляд бюджету'}</strong></div><div class="topbar-right"><span><i class="dot"></i>Фінанси під контролем</span><button class="icon-button" data-action="logout" aria-label="Вийти з акаунта">${icon('logout')}</button><span class="avatar">${esc(session.email()[0]?.toUpperCase())}</span></div></header><main id="main">${content}<footer class="page-footer"><span>© ${new Date().getFullYear()} CoBudget</span><span>Менше турбот. Більше спільних планів.</span></footer></main></div>`;
    document.querySelector('#budget-select')?.addEventListener('change', e => {
        const id = e.target.value;
        localStorage.setItem('cobudget_budget', id);
        location.assign(url(current === 'budgets' ? 'dashboard' : current, id));
    });
}
function safeNext() {
    const next = params.get('next');
    if (next && /^\/(invite|dashboard|budgets|transactions|categories|members|add-transaction)\.html(?:\?[^#]*)?$/.test(next))
        return next;
    return '/budgets.html';
}
function authPage() {
    const register = page === 'register';
    document.title = `${register ? 'Реєстрація' : 'Вхід'} — CoBudget`;
    root.innerHTML = `<div class="auth"><section class="auth-story">${brand()}<div><div class="eyebrow">Гроші об’єднують плани</div><h1>Ваші фінанси.<br>Спільні можливості.</h1><p>Один простір для щоденних витрат, великих планів і людей, з якими ви їх розділяєте.</p><div class="auth-art" aria-hidden="true"><small>МАЛЕНЬКІ КРОКИ. ВЕЛИКІ ПЛАНИ.</small><div class="art-title">Більше ясності.<br>Менше турбот.</div><div class="art-bars">${[28, 43, 35, 56, 49, 67, 80].map(h => `<span style="--h:${h}px"></span>`).join('')}</div></div></div><small>CoBudget · Плануйте життя, а не таблиці.</small></section><section class="auth-form-area"><main id="main" class="auth-form" style="padding:0">${brand()}<div class="eyebrow">Почнімо з простого</div><h1>${register ? 'Створіть свій простір' : 'Раді бачити вас знову'}</h1><p>${register ? 'Зареєструйтеся та зробіть перший крок до впорядкованих фінансів.' : 'Увійдіть, щоб продовжити керувати своїм бюджетом.'}</p><form id="auth-form"><label class="field"><span>Електронна пошта</span><input name="email" type="email" autocomplete="email" placeholder="you@example.com" required maxlength="254"></label><label class="field"><span>Пароль</span><input name="password" type="password" autocomplete="${register ? 'new-password' : 'current-password'}" placeholder="${register ? 'Щонайменше 8 символів' : 'Ваш пароль'}" required ${register ? 'minlength="8"' : ''}></label><div class="error" role="alert"></div><button class="button" type="submit">${register ? 'Створити акаунт' : 'Увійти в CoBudget'}${icon('arrow')}</button></form><div class="auth-switch">${register ? 'Вже маєте акаунт?' : 'Ще немає акаунта?'} <a href="/${register ? 'login' : 'register'}.html?next=${encodeURIComponent(safeNext())}">${register ? 'Увійти' : 'Зареєструватися'}</a></div></main></section></div>`;
    bindForm(document.querySelector('#auth-form'), async (data) => {
        const email = String(data.get('email')).trim();
        const password = String(data.get('password'));
        if (register)
            await api.register(email, password);
        await api.login(email, password);
        location.assign(safeNext());
    });
}
async function refreshAfterSave(text) { modal.close(); toast(text); await start(); }
function budgetForm(edit = false, id) {
    const target = edit ? budgets.find(b => b.id === id) : undefined;
    openForm(edit ? 'Редагувати бюджет' : 'Новий бюджет', `${field('Назва бюджету', 'name', target?.name, 'required maxlength="100" placeholder="Наприклад, Сімейний бюджет"')}<label class="field"><span>Опис · необов’язково</span><textarea name="description" maxlength="500" placeholder="Для чого цей бюджет?">${esc(target?.description)}</textarea></label>`, async (data) => {
        const body = { name: String(data.get('name')).trim(), description: String(data.get('description')).trim() };
        const result = target ? await api.patch(`/budgets/${target.id}`, body) : await api.post('/budgets', body);
        localStorage.setItem('cobudget_budget', result.id);
        if (!target)
            location.assign(url('dashboard', result.id));
        else
            await refreshAfterSave('Бюджет оновлено');
    }, edit ? 'Зберегти зміни' : 'Створити бюджет');
}
function budgetsPage() {
    shell(heading('Мої бюджети', 'Особисті витрати та спільні плани — кожному свій простір.', button('new-budget', 'Створити бюджет')) + (budgets.length ? `<div class="budget-grid">${budgets.map(b => `<article class="card budget-card"><div class="panel-heading" style="margin:0"><span class="avatar">${icon('wallet')}</span><span class="badge">${b.role === 'owner' ? 'Власник' : 'Учасник'}</span></div><h2>${esc(b.name)}</h2><p>${esc(b.description || 'Ваш простір для фінансових планів.')}</p><div class="actions"><a class="button secondary" href="${url('dashboard', b.id)}">Відкрити ${icon('arrow')}</a>${b.role === 'owner' ? `<button class="icon-button" data-action="edit-budget" data-id="${esc(b.id)}" aria-label="Редагувати ${esc(b.name)}">${icon('edit')}</button>` : ''}</div></article>`).join('')}</div>` : `<section class="card">${empty('Почніть із першого бюджету', 'Створіть особистий або спільний бюджет. Категорії вже будуть готові.', button('new-budget', 'Створити бюджет'))}</section>`));
}
function categoryProgress(c, i) {
    const limit = Number(c.limit_amount);
    const percent = limit > 0 ? Math.min(100, Number(c.spent) / limit * 100) : 0;
    const over = limit > 0 && Number(c.spent) > limit;
    return `<div class="category-row" style="--tone:${over ? '#c88473' : palette[i % palette.length]}"><div class="category-line"><span class="category-dot"></span><strong>${esc(c.name)}</strong><small>${money(c.spent)}${limit ? ` <span style="opacity:.6">/ ${money(limit)}</span>` : ''}</small></div>${limit ? `<div class="progress" role="progressbar" aria-label="${esc(c.name)}: використано ліміту" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(percent)}"><span style="width:${percent}%"></span></div><small class="category-hint ${over ? 'negative' : ''}">${over ? `Перевищено на ${money(Number(c.spent) - limit)}` : `Залишилося ${money(limit - Number(c.spent))}`}</small>` : '<small class="category-hint">Ліміт не встановлено</small>'}</div>`;
}
function transactionTable(items, editable = false) {
    if (!items.length)
        return empty('Тут з’являться ваші транзакції', 'Додайте перший дохід чи витрату або змініть фільтри.', button('new-transaction', 'Додати транзакцію'));
    return `<div class="table-wrap"><table><thead><tr><th>ТРАНЗАКЦІЯ</th><th>КАТЕГОРІЯ</th><th>ДАТА</th><th class="amount">СУМА</th>${editable ? '<th><span class="sr-only">Дії</span></th>' : ''}</tr></thead><tbody>${items.map(t => {
        const category = categories.find(c => c.id === t.category_id);
        const canEdit = owner() || t.user_id === session.userId();
        return `<tr><td><div class="transaction-title"><span class="tile">${icon(t.type === 'income' ? 'down' : 'up')}</span><div><strong>${esc(t.comment || category?.name || 'Транзакція')}</strong><small>${t.type === 'income' ? 'Надходження' : 'Витрата'}</small></div></div></td><td><span class="badge">${esc(category?.name || 'Архівна категорія')}</span></td><td class="muted">${date(t.txn_date)}</td><td class="amount ${t.type === 'income' ? 'positive' : ''}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</td>${editable ? `<td>${canEdit ? `<button class="icon-button" data-action="edit-transaction" data-id="${esc(t.id)}" aria-label="Редагувати транзакцію ${esc(t.comment || category?.name)}">${icon('edit')}</button><button class="icon-button" data-action="delete-transaction" data-id="${esc(t.id)}" aria-label="Видалити транзакцію ${esc(t.comment || category?.name)}">${icon('trash')}</button>` : ''}</td>` : ''}</tr>`;
    }).join('')}</tbody></table></div>`;
}
function dashboard() {
    if (!summary || !budget)
        return;
    const expenses = summary.categories.filter(c => c.type === 'expense').sort((a, b) => Number(b.spent) - Number(a.spent) || Number(b.limit_amount) - Number(a.limit_amount));
    const spent = expenses.filter(c => Number(c.spent) > 0).sort((a, b) => Number(b.spent) - Number(a.spent));
    const total = Number(summary.expense_total);
    const archivedTotal = total - spent.reduce((sum, category) => sum + Number(category.spent), 0);
    if (archivedTotal > 0.005)
        spent.push({ id: 'archived', name: 'Архівні категорії', type: 'expense', spent: archivedTotal, limit_amount: null, status: null });
    let cursor = 0;
    const segments = spent.map((c, i) => { const start = cursor; cursor += total ? Number(c.spent) / total * 100 : 0; return `${palette[i % palette.length]} ${start}% ${cursor}%`; });
    shell(heading(budget.name, 'Повна картина ваших фінансів. Усе важливе — поруч.', button('new-transaction', 'Додати транзакцію')) + `<section class="cards" aria-label="Підсумок за весь час"><article class="card stat primary"><div class="stat-label">${icon('wallet')}Загальний баланс</div><div class="stat-value">${money(summary.balance)}</div><small>Ваші надходження мінус витрати</small></article><article class="card stat"><div class="stat-label"><span class="positive">${icon('down')}</span>Надходження</div><div class="stat-value">${money(summary.income_total)}</div><div class="stat-foot">Усі доходи за весь час</div></article><article class="card stat"><div class="stat-label"><span class="negative">${icon('up')}</span>Витрати</div><div class="stat-value">${money(summary.expense_total)}</div><div class="stat-foot">Усі витрати за весь час</div></article></section><div class="dashboard-grid"><section class="card"><div class="panel-heading"><div><h2>Бюджет за категоріями</h2><p>Витрати та встановлені ліміти · за весь час</p></div><a class="text-link" href="${url('categories')}">Усі категорії ↗</a></div>${expenses.length ? expenses.slice(0, 5).map(categoryProgress).join('') : empty('Категорій ще немає', 'Додайте категорії для обліку витрат.')}</section><section class="card"><div class="panel-heading"><div><h2>Куди йдуть гроші</h2><p>Структура витрат за весь час</p></div>${icon('tag')}</div>${spent.length ? `<div class="split-chart"><div class="donut" role="img" aria-label="Загальні витрати ${money(total)}. Розподіл наведено поруч." style="background:conic-gradient(${segments.join(',')})"><div class="donut-hole"><small>Усього витрат</small><strong>${money(total)}</strong><small>${spent.length} категорій</small></div></div><div class="legend">${spent.map((c, i) => `<div class="legend-row" style="--tone:${palette[i % palette.length]}"><i class="category-dot"></i><span>${esc(c.name)}</span><strong>${Math.round(Number(c.spent) / total * 100)}%</strong></div>`).join('')}</div></div>` : empty('Ваші витрати наочно', 'Діаграма з’явиться після першої витрати.')}</section></div><section class="card"><div class="panel-heading"><div><h2>Останні транзакції</h2><p>Кожен рух коштів на своєму місці</p></div><a class="text-link" href="${url('transactions')}">Переглянути всі ↗</a></div>${transactionTable(transactions.items)}</section>`);
}
function transactionForm(id) {
    const transaction = transactions.items.find(t => t.id === id);
    const available = categories.filter(c => !c.is_archived);
    if (!available.length) {
        toast('Спершу власник має створити категорію.');
        return;
    }
    openForm(transaction ? 'Редагувати транзакцію' : 'Нова транзакція', `<div class="form-grid">${field('Сума, ₴', 'amount', transaction ? String(transaction.amount) : '', 'type="number" min="0.01" step="0.01" required placeholder="0,00"')}${field('Дата', 'txn_date', transaction?.txn_date || today(), `type="date" max="${today()}" required`)}</div><label class="field"><span>Категорія</span><select name="category_id" aria-label="Категорія" required><option value="">Оберіть категорію</option>${['expense', 'income'].map(type => `<optgroup label="${type === 'income' ? 'Доходи' : 'Витрати'}">${available.filter(c => c.type === type).map(c => `<option value="${esc(c.id)}" ${c.id === transaction?.category_id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>${field('Коментар · необов’язково', 'comment', transaction?.comment || '', 'maxlength="255" placeholder="Наприклад, покупки на тиждень"')}`, async (data) => {
        const body = { amount: String(data.get('amount')), category_id: String(data.get('category_id')), txn_date: String(data.get('txn_date')), comment: String(data.get('comment')).trim() };
        if (transaction)
            await api.patch(`${base()}/transactions/${transaction.id}`, body);
        else
            await api.post(`${base()}/transactions`, body);
        if (page === 'add-transaction')
            location.assign(url('transactions'));
        else
            await refreshAfterSave(transaction ? 'Транзакцію оновлено' : 'Транзакцію додано');
    }, transaction ? 'Зберегти зміни' : 'Додати транзакцію');
}
function transactionsPage() {
    const selected = (key, value) => params.get(key) === value ? 'selected' : '';
    const pages = Math.max(1, Math.ceil(transactions.total / transactions.page_size));
    shell(heading('Транзакції', 'Історія ваших доходів і витрат, без зайвих складнощів.', button('new-transaction', 'Додати транзакцію')) + `<section class="card"><form class="filters" method="get"><input type="hidden" name="id" value="${esc(budget?.id)}"><input name="search" aria-label="Пошук транзакцій" placeholder="Пошук за коментарем…" value="${esc(params.get('search'))}"><select name="type" aria-label="Тип транзакції"><option value="">Усі типи</option><option value="expense" ${selected('type', 'expense')}>Витрати</option><option value="income" ${selected('type', 'income')}>Надходження</option></select><select name="category_id" aria-label="Категорія"><option value="">Усі категорії</option>${categories.map(c => `<option value="${esc(c.id)}" ${selected('category_id', c.id)}>${esc(c.name)}</option>`).join('')}</select><select name="sort_by" aria-label="Сортування"><option value="txn_date">За датою</option><option value="amount" ${selected('sort_by', 'amount')}>За сумою</option></select><select name="order" aria-label="Порядок"><option value="desc">За спаданням</option><option value="asc" ${selected('order', 'asc')}>За зростанням</option></select><label class="filter-date">Від<input type="date" name="date_from" value="${esc(params.get('date_from'))}" aria-label="Початкова дата"></label><label class="filter-date">До<input type="date" name="date_to" value="${esc(params.get('date_to'))}" aria-label="Кінцева дата"></label><button class="button" type="submit">Застосувати</button><a class="button secondary" href="${url('transactions')}">Скинути</a></form>${transactionTable(transactions.items, true)}<div class="pagination"><span>Знайдено: ${transactions.total} · ${transactions.page} / ${pages}</span><button class="button secondary" data-action="previous" ${transactions.page <= 1 ? 'disabled' : ''} aria-label="Попередня сторінка">←</button><button class="button secondary" data-action="next" ${transactions.page >= pages ? 'disabled' : ''} aria-label="Наступна сторінка">→</button></div></section>`);
}
function categoriesPage() {
    shell(heading('Категорії', 'Надайте кожній витраті місце, а кожному плану — межі.', owner() ? button('new-category', 'Додати категорію') : '') + `<div class="budget-grid">${categories.filter(c => !c.is_archived).map((c, i) => `<article class="card"><div class="panel-heading"><h2>${esc(c.name)}</h2><span class="badge">${c.type === 'income' ? 'Дохід' : 'Витрата'}</span></div>${categoryProgress(summary?.categories.find(s => s.id === c.id) || { ...c, spent: 0, status: null }, i)}${owner() ? `<div class="actions">${button('edit-category', 'Редагувати', 'edit', true, c.id)}<button class="icon-button" data-action="archive-category" data-id="${esc(c.id)}" aria-label="Архівувати ${esc(c.name)}">${icon('trash')}</button></div>` : ''}</article>`).join('') || `<section class="card">${empty('Категорій ще немає', 'Власник бюджету може додавати категорії доходів та витрат.')}</section>`}</div>`);
}
function categoryForm(id) {
    const category = categories.find(c => c.id === id);
    openForm(category ? 'Редагувати категорію' : 'Нова категорія', `${field('Назва', 'name', category?.name, 'required maxlength="100" placeholder="Назва категорії"')}${!category ? '<label class="field"><span>Тип</span><select name="type"><option value="expense">Витрата</option><option value="income">Дохід</option></select></label>' : ''}${field('Ліміт, ₴ · необов’язково', 'limit_amount', category?.limit_amount ? String(category.limit_amount) : '', 'type="number" min="0.01" step="0.01" placeholder="Без ліміту"')}<p>Ліміт застосовується до всіх витрат категорії за весь час.</p>`, async (data) => {
        const body = { name: String(data.get('name')).trim(), limit_amount: data.get('limit_amount') ? String(data.get('limit_amount')) : null };
        if (category)
            await api.patch(`${base()}/categories/${category.id}`, body);
        else
            await api.post(`${base()}/categories`, { ...body, type: data.get('type') });
        await refreshAfterSave('Категорію збережено');
    });
    const typeSelect = modal.querySelector('[name="type"]');
    const limitInput = modal.querySelector('[name="limit_amount"]');
    const syncLimit = () => {
        const income = (category?.type || typeSelect?.value) === 'income';
        limitInput.disabled = income;
        if (income)
            limitInput.value = '';
    };
    typeSelect?.addEventListener('change', syncLimit);
    syncLimit();
}
function membersPage() {
    shell(heading('Разом до спільних цілей', 'Учасники вашого бюджету та їхні можливості.', owner() ? button('invite', 'Запросити учасника', 'users') : '') + `<section class="card"><div class="panel-heading"><h2>Учасники бюджету</h2><span class="badge">${members.length} учасників</span></div><div class="notice">Власники керують бюджетом, категоріями та учасниками. Учасники додають транзакції й редагують власні записи.</div><div class="member-list">${members.map(m => `<div class="member-row"><span class="avatar">${esc(m.email[0]?.toUpperCase())}</span><div class="identity"><strong>${esc(m.email)}${m.user_id === session.userId() ? ' (ви)' : ''}</strong><small>Приєднався ${date(m.joined_at)}</small></div><span class="badge">${m.role === 'owner' ? 'Власник' : 'Учасник'}</span>${owner() && m.user_id !== session.userId() ? `<button class="icon-button" data-action="role" data-id="${esc(m.user_id)}" aria-label="Змінити роль ${esc(m.email)}">${icon('edit')}</button><button class="icon-button" data-action="remove-member" data-id="${esc(m.user_id)}" aria-label="Видалити учасника ${esc(m.email)}">${icon('trash')}</button>` : ''}</div>`).join('')}</div></section>`);
}
function confirmAction(title, text, execute) {
    openForm(title, `<p>${esc(text)}</p>`, async () => { await execute(); await refreshAfterSave('Зміни збережено'); }, 'Підтвердити', true);
}
async function createInvite() {
    const invite = await api.post(`${base()}/invites`);
    const link = `${location.origin}/invite.html?token=${encodeURIComponent(invite.token)}`;
    modal.innerHTML = `<div class="panel-heading"><h2 id="modal-title">Запросіть до свого бюджету</h2><button class="icon-button" data-action="close" aria-label="Закрити">${icon('close')}</button></div><p>Поділіться посиланням з людиною, з якою ведете бюджет. Запрошення дійсне до ${date(invite.expires_at)}.</p>${field('Посилання-запрошення', 'invite-link', link, 'readonly')}<div class="actions">${button('copy-invite', 'Копіювати посилання', 'check')}</div>`;
    modal.showModal();
}
async function invitePage() {
    const token = params.get('token');
    if (!token)
        throw new Error('У посиланні немає токена запрошення. Попросіть власника надіслати нове.');
    const invite = await api.get(`/invites/${encodeURIComponent(token)}`);
    root.innerHTML = `<main id="main" class="invite-page">${brand()}<section class="card"><span class="avatar">${icon('users')}</span><h1>Вас запросили!</h1><p>Приєднайтеся до бюджету <strong>${esc(invite.budget_name)}</strong> та керуйте фінансами разом.</p><small>Дійсне до ${date(invite.expires_at)}</small>${session.token() ? '<form id="accept-invite"><div class="error" role="alert"></div><button class="button" type="submit">Приєднатися до бюджету</button></form>' : `<div class="actions"><a class="button" href="/login.html?next=${encodeURIComponent(location.pathname + location.search)}">Увійти та приєднатися</a><a class="button secondary" href="/register.html?next=${encodeURIComponent(location.pathname + location.search)}">Створити акаунт</a></div>`}</section></main>`;
    const form = document.querySelector('#accept-invite');
    if (form)
        bindForm(form, async () => {
            const result = await api.post(`/invites/${encodeURIComponent(token)}/accept`);
            location.assign(url('dashboard', result.budget_id));
        });
}
async function load() {
    if (page === 'login' || page === 'register') {
        authPage();
        return;
    }
    if (page === 'invite') {
        await invitePage();
        return;
    }
    if (!session.token()) {
        location.replace('/login.html');
        return;
    }
    budgets = await api.get('/budgets');
    const requestedId = params.get('id');
    budget = budgets.find(b => b.id === (requestedId || localStorage.getItem('cobudget_budget'))) || (requestedId ? undefined : budgets[0]);
    if (requestedId && !budget && page !== 'budgets')
        throw new Error('Бюджет не знайдено або у вас немає доступу. Відкрийте список своїх бюджетів.');
    if (page === 'budgets' || !budget) {
        budgetsPage();
        return;
    }
    localStorage.setItem('cobudget_budget', budget.id);
    const query = new URLSearchParams();
    if (page === 'transactions') {
        for (const key of ['search', 'type', 'category_id', 'date_from', 'date_to', 'sort_by', 'order', 'page']) {
            const value = params.get(key);
            if (value)
                query.set(key, value);
        }
        query.set('page_size', '20');
    }
    else
        query.set('page_size', '5');
    [categories, summary, members, transactions] = await Promise.all([
        api.get(`${base()}/categories`), api.get(`${base()}/summary`),
        api.get(`${base()}/members`), api.get(`${base()}/transactions?${query}`),
    ]);
    document.title = `${titles[page] || 'Огляд бюджету'} — CoBudget`;
    if (page === 'transactions')
        transactionsPage();
    else if (page === 'categories')
        categoriesPage();
    else if (page === 'members')
        membersPage();
    else {
        dashboard();
        if (page === 'add-transaction')
            transactionForm();
    }
}
async function handleAction(action, id) {
    if (action === 'close')
        modal.close();
    else if (action === 'logout') {
        session.clear();
        location.assign('/login.html');
    }
    else if (action === 'new-budget')
        budgetForm();
    else if (action === 'edit-budget')
        budgetForm(true, id);
    else if (action === 'new-transaction')
        transactionForm();
    else if (action === 'edit-transaction')
        transactionForm(id);
    else if (action === 'new-category')
        categoryForm();
    else if (action === 'edit-category')
        categoryForm(id);
    else if (action === 'delete-transaction')
        confirmAction('Видалити транзакцію?', 'Запис буде видалено, а підсумки бюджету перераховано. Цю дію неможливо скасувати.', () => api.delete(`${base()}/transactions/${id}`));
    else if (action === 'archive-category')
        confirmAction('Архівувати категорію?', 'Існуючі транзакції залишаться в історії. Додавати нові записи до цієї категорії буде неможливо.', () => api.delete(`${base()}/categories/${id}`));
    else if (action === 'remove-member')
        confirmAction('Видалити учасника?', 'Учасник втратить доступ до бюджету. Історія транзакцій збережеться.', () => api.delete(`${base()}/members/${id}`));
    else if (action === 'role') {
        const member = members.find(m => m.user_id === id);
        if (member)
            confirmAction('Змінити роль учасника?', `${member.email}: ${member.role === 'owner' ? 'учасник' : 'власник із правом керування бюджетом і доступом інших учасників'}.`, () => api.patch(`${base()}/members/${id}`, { role: member.role === 'owner' ? 'member' : 'owner' }));
    }
    else if (action === 'invite')
        await createInvite();
    else if (action === 'copy-invite') {
        const input = modal.querySelector('[name="invite-link"]');
        try {
            await navigator.clipboard.writeText(input.value);
            toast('Посилання скопійовано');
        }
        catch {
            input.select();
            toast('Скопіюйте виділене посилання вручну.');
        }
    }
    else if (action === 'next' || action === 'previous') {
        params.set('page', String(transactions.page + (action === 'next' ? 1 : -1)));
        location.assign(`${location.pathname}?${params}`);
    }
    else if (action === 'retry') {
        root.innerHTML = '<div class="loading" role="status">Завантажуємо…</div>';
        await start();
    }
}
document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
    if (!target || target.disabled)
        return;
    const action = target.dataset.action;
    if (!action)
        return;
    target.disabled = true;
    void handleAction(action, target.dataset.id).catch(e => toast(message(e))).finally(() => { target.disabled = false; });
});
async function start() {
    try {
        await load();
    }
    catch (e) {
        const content = `<section class="card">${empty('Не вдалося завантажити сторінку', message(e))}<div class="actions" style="justify-content:center">${button('retry', 'Спробувати ще раз', 'swap')}<a class="button secondary" href="/budgets.html">Мої бюджети</a></div></section>`;
        if (session.token() && page !== 'invite')
            shell(content);
        else
            root.innerHTML = `<main id="main" class="invite-page">${brand()}${content}</main>`;
    }
}
void start();
