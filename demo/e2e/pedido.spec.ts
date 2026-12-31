import { randomUUID } from 'node:crypto';
import { expect, test, type APIResponse, type Page } from '@playwright/test';

/** O Pix simulado é aprovado 20 s depois; a folga cobre máquinas lentas. */
const PIX_TIMEOUT = 60_000;
const PASSWORD = 'Senha123';

const newId = () => randomUUID().slice(0, 8).toUpperCase();
const step = (page: Page, text: string) => page.getByText(text, { exact: true }).first();

/** Erros de hidratação e de código aparecem no console: nenhum é aceito. */
function watchConsole(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    // respostas 4xx esperadas também viram "erro" no console do navegador
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) problems.push(message.text());
  });
  return problems;
}

async function register(page: Page, id: string) {
  // o cadastro é limitado por IP: um por empresa deixa repetir a suíte (na Vercel, a plataforma reescreve este cabeçalho)
  await page.route('**/api/auth/register', (route) =>
    route.continue({ headers: { ...route.request().headers(), 'x-forwarded-for': `e2e-${id}` } }),
  );
  await page.goto('/register');
  await page.getByLabel('Nome da empresa').fill(`Loja ${id}`);
  await page.getByLabel('Seu nome').fill('Pessoa de Teste');
  await page.getByLabel('E-mail').fill(`e2e-${id.toLowerCase()}@example.com`);
  await page.getByLabel('Senha', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirme a senha').fill(PASSWORD);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page).toHaveURL(/\/$/);
}

const post = (page: Page, url: string, data: unknown, headers = {}) => page.request.post(url, { data, headers });
const idOf = async (response: APIResponse) => {
  expect(response.ok(), await response.text()).toBe(true);
  return ((await response.json()) as { id: string }).id;
};

async function createProduct(page: Page, sku: string, stock: number) {
  const id = await idOf(
    await post(page, '/api/products', { sku, name: `Caneca ${sku}`, description: null, price: 25, category: 'Home', isFeatured: false }),
  );
  if (stock) {
    const entry = await post(page, `/api/inventory/${id}/movements`, { type: 'Entry', quantity: stock, reason: null });
    expect(entry.ok(), await entry.text()).toBe(true);
  }
  return id;
}

async function chooseOption(page: Page, text: string) {
  await page.locator('.ant-select-item-option').filter({ hasText: text }).first().click();
}

async function placeOrder(page: Page, sku: string, method: 'Pix' | 'Cartão de crédito', testCard?: string) {
  await page.goto('/orders/new');
  await page.getByRole('combobox').first().click();
  await page.keyboard.type(sku);
  await chooseOption(page, sku);
  await expect(page.getByRole('cell', { name: sku, exact: true })).toBeVisible();
  await page.getByText(method, { exact: true }).click();
  if (testCard) {
    await page.getByLabel('Cartão de teste').click();
    await chooseOption(page, testCard);
  }
  await page.getByRole('button', { name: 'Finalizar pedido' }).click();
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);
}

async function openMenu(page: Page, item: string) {
  const hamburger = page.getByRole('button', { name: 'Abrir menu' });
  if (await hamburger.isVisible()) await hamburger.click();
  await page.getByRole('menuitem', { name: item }).click();
}

test('da criação da empresa ao pedido confirmado', async ({ page }) => {
  test.setTimeout(180_000);
  const problems = watchConsole(page);
  const id = newId();
  const sku = `E2E-${id}`;

  await test.step('cadastra a empresa e a sessão sobrevive à recarga', async () => {
    await register(page, id);
    await page.reload();
    await openMenu(page, 'Pedidos');
    await expect(page).toHaveURL(/\/orders$/);
  });

  await test.step('cadastra o produto', async () => {
    await page.goto('/products/new');
    await page.getByLabel('SKU').fill(sku);
    await page.getByLabel('Nome').fill(`Caneca ${id}`);
    await page.getByLabel('Categoria').click();
    await chooseOption(page, 'Casa');
    await page.getByRole('tab', { name: 'Preço e descrição' }).click();
    await page.getByRole('spinbutton', { name: 'Preço' }).fill('25');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
  });

  await test.step('dá entrada no estoque', async () => {
    await page.goto('/inventory');
    await page.getByRole('cell', { name: sku }).click();
    await page.getByRole('button', { name: 'Nova movimentação' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Quantidade').fill('10');
    await dialog.getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByRole('cell', { name: '+10' })).toBeVisible();
  });

  await test.step('cartão aprovado confirma o pedido', async () => {
    await placeOrder(page, sku, 'Cartão de crédito', 'aprovado');
    await expect(step(page, 'Pedido confirmado')).toBeVisible();
  });

  await test.step('cartão recusado cancela e devolve a reserva', async () => {
    await placeOrder(page, sku, 'Cartão de crédito', 'recusado');
    await expect(step(page, 'Reserva de estoque devolvida')).toBeVisible();
    await expect(step(page, 'Pedido cancelado')).toBeVisible();
  });

  await test.step('Pix mostra o código e é confirmado sem recarregar', async () => {
    await placeOrder(page, sku, 'Pix');
    await expect(page.getByText('Pague com Pix')).toBeVisible();
    await expect(step(page, 'Pedido confirmado')).toBeVisible({ timeout: PIX_TIMEOUT });
  });

  await page.goto('/inventory');
  await expect(page.getByRole('row', { name: new RegExp(sku) })).toContainText(/8.*0.*8/);
  expect(problems).toEqual([]);
});

test('o painel de outra aba recebe o pedido pelo Realtime', async ({ page, context }) => {
  const id = newId();
  await register(page, id);
  const productId = await createProduct(page, `RT-${id}`, 5);

  const other = await context.newPage();
  const socket = other.waitForEvent('websocket', (ws) => ws.url().includes('/realtime/'));
  await other.goto('/');
  const joined = (await socket).waitForEvent('framereceived', (frame) => String(frame.payload).includes('Subscribed to PostgreSQL'));
  await joined;

  const orderId = await idOf(
    await post(
      page,
      '/api/orders',
      { paymentMethod: 'CreditCard', paymentToken: 'pm_card_visa', items: [{ productId, quantity: 1 }] },
      { 'Idempotency-Key': randomUUID() },
    ),
  );
  const { number } = (await (await page.request.get(`/api/orders/${orderId}`)).json()) as { number: string };
  await expect(other.getByText(number).first()).toBeVisible({ timeout: 10_000 });
});

test('empresas e perfis ficam isolados', async ({ page, browser }) => {
  const id = newId();
  await register(page, id);
  const productId = await createProduct(page, `ISO-${id}`, 3);
  const orderId = await idOf(await post(page, '/api/orders', { paymentMethod: 'Pix', items: [{ productId, quantity: 1 }] }));

  await test.step('outra empresa recebe 404', async () => {
    const other = await (await browser.newContext()).newPage();
    await register(other, newId());
    for (const url of [`/api/products/${productId}`, `/api/inventory/${productId}`, `/api/orders/${orderId}`, `/api/payments/orders/${orderId}`])
      expect((await other.request.get(url)).status(), url).toBe(404);
    expect((await (await other.request.get('/api/orders')).json()).totalCount).toBe(0);
    await other.goto(`/orders/${orderId}`);
    await expect(other.getByText('Página não encontrada').or(other.getByText(/não encontrado/)).first()).toBeVisible();
    await other.context().close();
  });

  await test.step('operador não administra', async () => {
    const email = `op-${id.toLowerCase()}@example.com`;
    await idOf(await post(page, '/api/users', { name: 'Otto', email, password: PASSWORD, role: 'Operator' }));
    const operator = await (await browser.newContext()).newPage();
    await operator.goto('/products');
    await expect(operator).toHaveURL(/\/login\?from=%2Fproducts/);
    await operator.getByLabel('E-mail').fill(email);
    await operator.getByLabel('Senha').fill(PASSWORD);
    await operator.getByRole('button', { name: 'Entrar' }).click();
    await expect(operator).not.toHaveURL(/login/);
    expect((await operator.request.get('/api/users')).status()).toBe(403);
    expect((await operator.request.delete(`/api/products/${productId}`)).status()).toBe(403);
    expect((await operator.request.get('/api/orders')).status()).toBe(200);
    await operator.context().close();
  });

  await test.step('sem sessão, a API responde 401', async () => {
    const visitor = await browser.newContext();
    for (const url of ['/api/orders', '/api/auth/me', '/api/payments/checkout/config'])
      expect((await visitor.request.get(url)).status(), url).toBe(401);
    expect((await visitor.request.get('/api/cron/reconcile')).status()).toBe(401);
    await visitor.close();
  });
});

test('tema e idioma continuam depois de recarregar, sem rolagem lateral', async ({ page }) => {
  const problems = watchConsole(page);
  await register(page, newId());
  // logo após o cadastro a página recarrega: um clique antes da hidratação se perde
  await expect(async () => {
    await page.getByRole('button', { name: 'Usar tema escuro' }).click({ timeout: 1_000 });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark', { timeout: 1_000 });
  }).toPass();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.context().addCookies([{ name: 'buynest.lang', value: 'en-US', url: page.url() }]);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');

  for (const path of ['/', '/products', '/products/new', '/inventory', '/orders', '/orders/new', '/payments', '/users']) {
    await page.goto(path);
    await expect(page.locator('main, .ant-layout-content').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
  expect(problems).toEqual([]);
});
