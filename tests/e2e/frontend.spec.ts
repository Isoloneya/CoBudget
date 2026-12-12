import { test, expect, type Page } from '@playwright/test';

const password = 'Frontend-test-2026';
async function register(page: Page, email: string) {
  await page.goto('/register.html');
  await page.getByLabel('Електронна пошта').fill(email);
  await page.getByLabel('Пароль', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Створити акаунт' }).click();
  await expect(page.getByRole('heading', { name: 'Мої бюджети' })).toBeVisible();
}
async function createBudget(page: Page, name: string) {
  await page.getByRole('button', { name: 'Створити бюджет' }).first().click();
  await page.getByLabel('Назва бюджету').fill(name);
  await page.getByRole('dialog').getByRole('button', { name: 'Створити бюджет' }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
}
async function transaction(page: Page, amount: string, category: string, comment: string) {
  await page.getByRole('button', { name: 'Додати транзакцію' }).first().click();
  await page.getByLabel('Сума, ₴').fill(amount);
  await page.getByRole('dialog').getByLabel('Категорія', { exact: true }).selectOption({ label: category });
  await page.getByLabel('Коментар').fill(comment);
  await page.getByRole('dialog').getByRole('button', { name: 'Додати транзакцію' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByText(comment, { exact: true })).toBeVisible();
}

test('real API: registration, budgeting, transactions, categories, invitation and mobile', async ({ page, browser }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', event => {
      console.error(`CSP violation: ${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  page.on('console', entry => {
    if (entry.type() === 'error') errors.push(entry.text());
  });
  await register(page, `owner-${Date.now()}@example.com`);
  await createBudget(page, 'Сімейний бюджет');
  await transaction(page, '45000', 'Зарплата', 'Зарплата за грудень');
  await transaction(page, '2450.50', 'Продукти', 'Покупки на тиждень');
  await transaction(page, '680', 'Транспорт', 'Пальне');
  await expect(page.locator('.stat.primary')).toContainText('41 869,50');
  await page.getByRole('link', { name: 'Категорії', exact: true }).click();
  const food = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Продукти', exact: true }) });
  await food.getByRole('button', { name: 'Редагувати' }).click();
  await page.getByLabel('Ліміт, ₴').fill('10000');
  await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
  await expect(food).toContainText('10 000,00');
  // Explicit null clears a limit; omitted fields must preserve it.
  await food.getByRole('button', { name: 'Редагувати' }).click();
  await page.getByLabel('Ліміт, ₴').fill('');
  await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
  await expect(food).toContainText('Ліміт не встановлено');
  await food.getByRole('button', { name: 'Редагувати' }).click();
  await page.getByLabel('Ліміт, ₴').fill('10000');
  await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
  await expect(food).toContainText('10 000,00');
  await page.getByRole('button', { name: 'Додати категорію' }).click();
  await page.getByRole('dialog').getByLabel('Назва', { exact: true }).fill('Подорожі');
  await page.getByLabel('Ліміт, ₴').fill('15000');
  await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Подорожі' })).toBeVisible();
  await page.getByRole('link', { name: 'Транзакції', exact: true }).click();
  await page.getByRole('button', { name: 'Редагувати транзакцію Покупки на тиждень' }).click();
  await page.getByLabel('Сума, ₴').fill('2500');
  await page.getByRole('button', { name: 'Зберегти зміни' }).click();
  await expect(page.locator('tbody')).toContainText('2 500,00');
  await page.getByLabel('Пошук транзакцій').fill('Покупки');
  await page.getByRole('button', { name: 'Застосувати' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('link', { name: 'Скинути', exact: true }).click();
  await expect(page.locator('tbody tr')).toHaveCount(3);
  await page.getByRole('button', { name: 'Видалити транзакцію Пальне' }).click();
  await page.getByRole('button', { name: 'Підтвердити' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(2);
  // User strings are rendered as text, never as HTML.
  await transaction(page, '100', 'Продукти', '<img src=x onerror=alert(1)>');
  await expect(page.locator('tbody img')).toHaveCount(0);
  await page.getByRole('button', { name: 'Редагувати транзакцію <img src=x onerror=alert(1)>' }).click();
  await page.getByLabel('Коментар').fill('Кава та десерт');
  await page.getByRole('button', { name: 'Зберегти зміни' }).click();
  await expect(page.getByText('Кава та десерт', { exact: true })).toBeVisible();
  await transaction(page, '3200', 'Комунальні', 'Комунальні послуги');
  await transaction(page, '1200', 'Подорожі', 'Квитки на вихідні');
  await page.getByRole('link', { name: 'Учасники', exact: true }).click();
  await page.getByRole('button', { name: 'Запросити учасника' }).click();
  const invite = await page.getByLabel('Посилання-запрошення').inputValue();
  const context = await browser.newContext();
  const guest = await context.newPage();
  await guest.goto(invite);
  await guest.getByRole('link', { name: 'Створити акаунт' }).click();
  await guest.getByLabel('Електронна пошта').fill(`guest-${Date.now()}@example.com`);
  await guest.getByLabel('Пароль', { exact: true }).fill(password);
  await guest.getByRole('button', { name: 'Створити акаунт' }).click();
  await guest.getByRole('button', { name: 'Приєднатися до бюджету' }).click();
  await expect(guest.getByRole('heading', { name: 'Сімейний бюджет', exact: true })).toBeVisible();
  await guest.getByRole('link', { name: 'Категорії', exact: true }).click();
  await expect(guest.getByRole('heading', { name: 'Подорожі' })).toBeVisible();
  await expect(guest.getByRole('button', { name: 'Додати категорію' })).toHaveCount(0);
  await context.close();
  await page.getByRole('button', { name: 'Закрити', exact: true }).click();
  await page.getByRole('link', { name: 'Огляд', exact: true }).click();
  await expect(page.locator('.stat.primary')).toContainText('38 000,00');
  await page.screenshot({ path: 'artifacts/dashboard-desktop.png', fullPage: true, animations: 'disabled' });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { name: 'Сімейний бюджет', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'artifacts/dashboard-mobile.png', fullPage: true, animations: 'disabled' });
  await page.getByRole('button', { name: 'Додати транзакцію' }).first().click();
  await expect(page.getByLabel('Сума, ₴')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Вийти з акаунта' }).click();
  await expect(page.getByRole('button', { name: 'Увійти в CoBudget' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('login error, session expiry and unavailable API are recoverable', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/login.html/);
  await page.getByLabel('Електронна пошта').fill('unknown@example.com');
  await page.getByLabel('Пароль', { exact: true }).fill('incorrect');
  await page.getByRole('button', { name: 'Увійти в CoBudget' }).click();
  await expect(page.getByRole('alert')).not.toBeEmpty();
  await expect(page.getByRole('button', { name: 'Увійти в CoBudget' })).toBeEnabled();
  await page.evaluate(() => localStorage.setItem('cobudget_token', 'expired'));
  await page.goto('/budgets.html');
  await expect(page).toHaveURL(/login.html\?next=/);
  await register(page, `errors-${Date.now()}@example.com`);
  await page.route('**/budgets', route => route.abort());
  await page.goto('/budgets.html');
  await expect(page.getByText('Не вдалося завантажити сторінку', { exact: true })).toBeVisible();
  await page.unroute('**/budgets');
  await page.getByRole('button', { name: 'Спробувати ще раз' }).click();
  await expect(page.getByRole('heading', { name: 'Мої бюджети' })).toBeVisible();
});
