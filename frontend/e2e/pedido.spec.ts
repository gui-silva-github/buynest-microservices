import { expect, test, type Page } from '@playwright/test';

/**
 * O caminho que atravessa todos os serviços: cadastro da empresa → produto (Catalog) → estoque (Inventory, criado por
 * evento) → pedido (Ordering + saga) → pagamento no modo Fake (Payment) → "Confirmado" em tempo real (SignalR).
 */
const unique = Date.now().toString(36).toUpperCase();
const sku = `E2E-${unique}`;
const productName = `Caneca ${unique}`;

/** O Pix simulado é aprovado alguns segundos depois; a folga cobre a reconciliação e máquinas lentas. */
const SAGA_TIMEOUT = 90_000;

async function chooseOption(page: Page, title: string) {
  await page.locator('.ant-select-item-option').filter({ hasText: title }).first().click();
}

async function placeOrder(page: Page, method: 'Pix' | 'Cartão de crédito', testCard?: string) {
  await page.goto('/orders/new');
  await page.getByRole('combobox').first().click();
  await page.keyboard.type(sku);
  await chooseOption(page, sku);
  await expect(page.getByRole('cell', { name: sku })).toBeVisible();

  await page.getByText(method, { exact: true }).click();
  if (testCard) {
    await page.getByLabel('Cartão de teste').click();
    await chooseOption(page, testCard);
  }
  await page.getByRole('button', { name: 'Finalizar pedido' }).click();
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);
}

const timelineStep = (page: Page, text: string) => page.getByText(text, { exact: true }).first();

test('da criação da empresa ao pedido confirmado', async ({ page }) => {
  test.setTimeout(240_000);

  await test.step('cadastra a empresa e a sessão sobrevive à recarga sem token no navegador', async () => {
    await page.goto('/register');
    await page.getByLabel('Nome da empresa').fill(`Loja ${unique}`);
    await page.getByLabel('Seu nome').fill('Pessoa de Teste');
    await page.getByLabel('E-mail').fill(`e2e-${unique.toLowerCase()}@example.com`);
    await page.getByLabel('Senha', { exact: true }).fill('Senha123');
    await page.getByLabel('Confirme a senha').fill('Senha123');
    await page.getByRole('button', { name: 'Criar conta' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.reload();
    await expect(page.getByRole('menuitem', { name: 'Pedidos' })).toBeVisible();
    expect(await page.evaluate('JSON.stringify(localStorage)')).not.toContain('eyJ');
    expect(await page.evaluate('document.cookie')).not.toContain('buynest_refresh');
  });

  await test.step('cadastra o produto', async () => {
    await page.goto('/products/new');
    await page.getByLabel('SKU').fill(sku);
    await page.getByLabel('Nome').fill(productName);
    await page.getByLabel('Categoria').click();
    await chooseOption(page, 'Casa');
    await page.getByRole('tab', { name: 'Preço e descrição' }).click();
    await page.getByRole('spinbutton', { name: 'Preço' }).fill('25');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(page).not.toHaveURL(/\/new$/);
  });

  await test.step('dá entrada no estoque criado pelo evento do catálogo', async () => {
    await expect(async () => {
      await page.goto('/inventory');
      await expect(page.getByRole('cell', { name: sku })).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 30_000 });
    await page.getByRole('cell', { name: sku }).click();
    await page.getByRole('button', { name: 'Nova movimentação' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Quantidade').fill('10');
    await dialog.getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByRole('cell', { name: '+10' })).toBeVisible();
  });

  await test.step('cartão de teste aprovado confirma o pedido', async () => {
    await placeOrder(page, 'Cartão de crédito', 'aprovado');
    await expect(timelineStep(page, 'Pedido confirmado')).toBeVisible({ timeout: SAGA_TIMEOUT });
  });

  await test.step('cartão de teste recusado cancela e devolve a reserva', async () => {
    await placeOrder(page, 'Cartão de crédito', 'recusado');
    await expect(timelineStep(page, 'Reserva de estoque devolvida')).toBeVisible({ timeout: SAGA_TIMEOUT });
    await expect(timelineStep(page, 'Pedido cancelado')).toBeVisible();
  });

  await test.step('Pix mostra o código e o pedido é confirmado sem recarregar', async () => {
    await placeOrder(page, 'Pix');
    await expect(page.getByText('Pague com Pix')).toBeVisible({ timeout: 30_000 });
    await expect(timelineStep(page, 'Pedido confirmado')).toBeVisible({ timeout: SAGA_TIMEOUT });
  });
});
