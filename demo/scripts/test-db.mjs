// Regras do banco: isolamento, permissões, estoque, pagamentos e concorrência (seção 12 da especificação).
// Roda contra o Supabase local (npx supabase start) e apaga as empresas que cria.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import pg from 'pg';

const url = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
if (!['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('Estes testes só rodam em banco local.');

const pool = new pg.Pool({ connectionString: url, max: 20 });
const admin = (sql, params) => pool.query(sql, params).then((result) => result.rows);

/** Executa como a API do Supabase faria: papel do banco + identidade no JWT. */
async function as(role, userId, sql, params) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: userId, role })]);
    await client.query(`set local role ${role}`);
    const { rows } = await client.query(sql, params);
    await client.query('commit');
    return rows;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
const user = (id, sql, params) => as('authenticated', id, sql, params);
const server = (sql, params) => as('service_role', null, sql, params);
const rejects = (promise, expected) => assert.rejects(promise, expected);
const DENIED = { code: '42501' };

const A = { admin: randomUUID(), operator: randomUUID() };
const B = { admin: randomUUID() };
const accounts = [A.admin, A.operator, B.admin];

const createAuthUser = (id) =>
  admin("insert into auth.users (id, email, aud, role) values ($1, $2, 'authenticated', 'authenticated')", [id, `${id}@example.com`]);

async function newProduct(owner, { stock = 0, price = 25, sku = `T-${randomUUID().slice(0, 8)}` } = {}) {
  const [{ id }] = await user(owner, "select create_product($1, 'Caneca', '', $2, 'Home', false) as id", [sku, price]);
  if (stock) await user(owner, "select register_movement($1, 'Entry', $2, null)", [id, stock]);
  return id;
}
const stockOf = async (productId) => (await admin('select * from stock_items where product_id = $1', [productId]))[0];
const orderOf = async (id) => (await admin('select * from orders where id = $1', [id]))[0];
const stepsOf = async (id) => (await admin('select step from order_timeline where order_id = $1 order by id', [id])).map((r) => r.step);
const place = async (userId, items, { method = 'CreditCard', provider = 'Fake', key = null } = {}) =>
  (await server('select place_order($1, $2, $3, $4, $5) as id', [userId, method, JSON.stringify(items), provider, key]))[0].id;
const line = (productId, quantity = 1) => ({ productId, quantity });
const settle = async (orderId, status, reason = null) =>
  (await server('select apply_payment_result($1, $2, $3, $4) as status', [orderId, status, `ref-${orderId}`, reason]))[0].status;
const age = (orderId, interval) => admin('update payments set created_at = now() - $2::interval where order_id = $1', [orderId, interval]);

before(async () => {
  for (const id of accounts) await createAuthUser(id);
  A.tenant = (await server("select register_tenant($1, 'Empresa A', 'Ana', $2) as id", [A.admin, `${A.admin}@example.com`]))[0].id;
  B.tenant = (await server("select register_tenant($1, 'Empresa B', 'Bia', $2) as id", [B.admin, `${B.admin}@example.com`]))[0].id;
  await server("select create_member($1, $2, 'Otto', $3, 'Operator')", [A.operator, A.tenant, `${A.operator}@example.com`]);
});

after(async () => {
  const tenants = [A.tenant, B.tenant].filter(Boolean);
  for (const table of ['orders', 'products', 'profiles']) await admin(`delete from ${table} where tenant_id = any($1)`, [tenants]);
  await admin('delete from tenants where id = any($1)', [tenants]);
  await admin('delete from auth.users where id = any($1)', [accounts]);
  await admin("delete from rate_limits where key like 'test:%'");
  await pool.end();
});

const TABLES = ['tenants', 'profiles', 'products', 'product_status_history', 'stock_items', 'stock_movements',
  'stock_reservations', 'orders', 'order_items', 'order_timeline', 'payments'];

test('empresa B não lê nem altera nada da empresa A', async () => {
  const product = await newProduct(A.admin, { stock: 5 });
  await place(A.admin, [line(product)]);
  for (const table of TABLES) {
    const column = table === 'tenants' ? 'id' : 'tenant_id';
    assert.equal((await user(B.admin, `select * from ${table} where ${column} = $1`, [A.tenant])).length, 0, table);
    assert.ok((await user(A.admin, `select * from ${table}`)).length > 0, `${table} deveria ter linhas para A`);
  }
  const notFound = { code: 'P0001', hint: '404' };
  await rejects(user(B.admin, "select update_product($1, 'x', null, 1, 'Home', false, 1)", [product]), notFound);
  await rejects(user(B.admin, "select change_product_status($1, 'Inactive', null)", [product]), notFound);
  await rejects(user(B.admin, 'select delete_product($1)', [product]), notFound);
  await rejects(user(B.admin, "select register_movement($1, 'Entry', 1, null)", [product]), notFound);
  await rejects(user(B.admin, 'select set_minimum_quantity($1, 1)', [product]), notFound);
  await rejects(place(B.admin, [line(product)]), { detail: 'product_not_found' });
  const lists = ['list_products(null,null,null,100,0)', 'list_stock(null,null,100,0)', 'list_orders(null,null,100,0)',
    'list_payments(null,null,null,null,100,0)', `list_movements('${product}',100,0)`];
  for (const call of lists) {
    assert.equal((await user(B.admin, `select ${call} as page`))[0].page.total, 0, call);
    assert.ok((await user(A.admin, `select ${call} as page`))[0].page.total > 0, call);
  }
});

test('sem sessão ou com usuário desativado não aparece nenhuma linha', async () => {
  for (const table of TABLES) await rejects(as('anon', null, `select * from ${table}`), DENIED);
  await admin('update profiles set is_active = false where id = $1', [A.operator]);
  try {
    for (const table of TABLES) assert.equal((await user(A.operator, `select * from ${table}`)).length, 0, table);
    await rejects(user(A.operator, "select register_movement($1, 'Entry', 1, null)", [randomUUID()]), { hint: '401' });
    await rejects(place(A.operator, [line(randomUUID())]), { hint: '401' });
  } finally {
    await admin('update profiles set is_active = true where id = $1', [A.operator]);
  }
});

test('operador recebe 403 em ação de administrador e só enxerga o próprio perfil', async () => {
  const id = await newProduct(A.admin);
  const forbidden = { code: 'P0001', hint: '403' };
  await rejects(newProduct(A.operator), forbidden);
  await rejects(user(A.operator, "select update_product($1, 'x', null, 1, 'Home', false, 1)", [id]), forbidden);
  await rejects(user(A.operator, "select change_product_status($1, 'Inactive', null)", [id]), forbidden);
  await rejects(user(A.operator, 'select delete_product($1)', [id]), forbidden);
  await rejects(user(A.operator, 'select set_minimum_quantity($1, 1)', [id]), forbidden);
  await user(A.operator, "select register_movement($1, 'Entry', 1, null)", [id]);
  assert.deepEqual((await user(A.operator, 'select id from profiles')).map((r) => r.id), [A.operator]);
  assert.equal((await user(A.admin, 'select id from profiles')).length, 2);
});

test('escrita direta falha para o usuário logado', async () => {
  for (const table of [...TABLES, 'processed_webhooks', 'rate_limits']) {
    await rejects(user(A.admin, `insert into ${table} default values`), DENIED, table);
    await rejects(user(A.admin, `delete from ${table}`), DENIED, table);
  }
  await rejects(user(A.admin, "update orders set status = 'Confirmed'"), DENIED);
  await rejects(user(A.admin, "update profiles set role = 'Admin'"), DENIED);
  await rejects(user(A.admin, 'select * from processed_webhooks'), DENIED);
  await rejects(user(A.admin, 'select * from rate_limits'), DENIED);
});

test('funções do servidor falham para o usuário logado e para visitante', async () => {
  const id = randomUUID();
  const calls = [
    [`select place_order('${id}', 'Pix', '[]', 'Fake')`],
    [`select apply_payment_result('${id}', 'Approved')`],
    ['select settle_due_payments()'],
    [`select register_tenant('${id}', 'x', 'x', 'x')`],
    [`select create_member('${id}', '${A.tenant}', 'x', 'x', 'Admin')`],
    ["select hit_rate_limit('test:x', 1, 1)"],
  ];
  for (const [sql] of calls) {
    await rejects(user(A.admin, sql), DENIED, sql);
    await rejects(as('anon', null, sql), DENIED, sql);
  }
  // rede de segurança: nenhuma função nova em public pode nascer aberta para visitante
  const open = await admin(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')`);
  assert.deepEqual(open, []);
});

test('produto: SKU único por empresa, versão, bloqueio, histórico e exclusão', async () => {
  const sku = `U-${randomUUID().slice(0, 8)}`;
  const id = await newProduct(A.admin, { sku, stock: 3 });
  await rejects(newProduct(A.admin, { sku: sku.toLowerCase() }), { detail: 'sku_in_use', hint: '409' });
  const other = await newProduct(B.admin, { sku });
  assert.ok(other, 'outra empresa pode usar o mesmo SKU');

  const update = (version, name = 'Caneca azul') =>
    user(A.admin, "select update_product($1, $2, null, 30, 'Home', true, $3)", [id, name, version]);
  await update(1);
  assert.equal((await stockOf(id)).product_name, 'Caneca azul');
  await rejects(update(1), { detail: 'concurrency_conflict', hint: '409' });

  const status = (value, reason = null) => user(A.admin, 'select change_product_status($1, $2, $3)', [id, value, reason]);
  await rejects(status('Active'), { detail: 'status_unchanged' });
  await rejects(status('Blocked', '  '), { detail: 'block_reason_required' });
  await status('Blocked', 'Recall');
  await rejects(update(3), { detail: 'product_blocked', hint: '422' });
  await rejects(place(A.admin, [line(id)]), { detail: 'product_unavailable' });
  await status('Active');
  const history = await admin('select to_status, reason from product_status_history where product_id = $1 order by changed_at', [id]);
  assert.deepEqual(history.map((h) => h.to_status), ['Active', 'Blocked', 'Active']);
  assert.equal(history[0].reason, 'Cadastro');

  const order = await place(A.admin, [line(id)]);
  await rejects(user(A.admin, 'select delete_product($1)', [id]), { detail: 'has_reservations' });
  await settle(order, 'Approved');
  await user(A.admin, 'select delete_product($1)', [id]);
  assert.equal((await admin('select * from order_items where order_id = $1', [order])).length, 1, 'pedido antigo continua');
});

test('estoque: entrada, saída, ajuste, mínimo e abaixo do mínimo', async () => {
  const id = await newProduct(A.admin, { stock: 10 });
  const move = (type, quantity) => user(A.operator, 'select register_movement($1, $2, $3, null)', [id, type, quantity]);
  await rejects(move('Entry', 0), { detail: 'invalid_quantity' });
  await rejects(move('Sale', 1), { detail: 'invalid_movement' });
  await place(A.admin, [line(id, 4)]);
  await rejects(move('Exit', 7), { detail: 'insufficient_stock' });
  await rejects(move('Adjustment', 3), { detail: 'adjust_below_reserved' });
  await move('Exit', 1);
  await move('Adjustment', 6);
  const setMinimum = (value) => user(A.admin, 'select set_minimum_quantity($1, $2)', [id, value]);
  await setMinimum(1);
  assert.equal((await stockOf(id)).is_below_minimum, false);
  await setMinimum(2);
  const item = await stockOf(id);
  assert.deepEqual([item.quantity_on_hand, item.quantity_reserved, item.quantity_available, item.is_below_minimum], [6, 4, 2, true]);
  const deltas = await admin(`select type, quantity_delta from stock_movements where stock_item_id = $1 order by created_at`, [item.id]);
  assert.deepEqual(deltas.map((d) => [d.type, d.quantity_delta]), [['Entry', 10], ['Reservation', 0], ['Exit', -1], ['Adjustment', -3]]);

  const empty = await newProduct(A.admin, { stock: 5 });
  await user(A.admin, "select register_movement($1, 'Adjustment', 0, null)", [empty]);
  assert.equal((await stockOf(empty)).quantity_on_hand, 0);
});

test('os três fluxos: venda baixa o estoque, recusa devolve a reserva, sem estoque nasce cancelado', async () => {
  const id = await newProduct(A.admin, { stock: 5, price: 19.9 });
  const approved = await place(A.admin, [line(id, 1), line(id, 1)]);
  assert.equal((await orderOf(approved)).total, '39.80', 'preço do banco e linhas repetidas somadas');
  assert.match((await orderOf(approved)).number, /^PED-\d{6}-[0-9A-F]{6}$/);
  assert.equal(await settle(approved, 'Approved'), 'Approved');
  assert.deepEqual(await stepsOf(approved), ['OrderPlaced', 'StockReserved', 'PaymentRequested', 'PaymentApproved', 'StockConfirmed', 'OrderConfirmed']);
  let item = await stockOf(id);
  assert.deepEqual([item.quantity_on_hand, item.quantity_reserved], [3, 0]);

  const rejected = await place(A.admin, [line(id, 3)]);
  assert.equal((await stockOf(id)).quantity_reserved, 3);
  await settle(rejected, 'Rejected', 'Saldo insuficiente.');
  assert.deepEqual(await stepsOf(rejected), ['OrderPlaced', 'StockReserved', 'PaymentRequested', 'PaymentRejected', 'StockReleased', 'OrderCancelled']);
  item = await stockOf(id);
  assert.deepEqual([item.quantity_on_hand, item.quantity_reserved], [3, 0]);
  assert.equal((await orderOf(rejected)).cancel_reason, 'Saldo insuficiente.');

  const short = await place(A.admin, [line(id, 4)]);
  assert.equal((await orderOf(short)).status, 'Cancelled');
  assert.deepEqual(await stepsOf(short), ['OrderPlaced', 'StockReservationFailed', 'OrderCancelled']);
  assert.equal((await admin('select * from payments where order_id = $1', [short])).length, 0);

  await rejects(place(A.admin, []), { detail: 'empty_order' });
  await rejects(place(A.admin, [line(id, 500), line(id, 500)]), { detail: 'invalid_quantity' });
});

test('a primeira decisão do pagamento vale', async () => {
  const id = await newProduct(A.admin, { stock: 2 });
  const order = await place(A.admin, [line(id)]);
  assert.equal(await settle(order, 'Pending'), 'Pending');
  assert.equal(await settle(order, 'Approved'), 'Approved');
  assert.equal(await settle(order, 'Rejected'), 'Approved');
  assert.equal((await orderOf(order)).status, 'Confirmed');
  const race = await place(A.admin, [line(id)]);
  const results = await Promise.all([settle(race, 'Approved'), settle(race, 'Rejected'), settle(race, 'Approved')]);
  assert.equal(new Set(results).size, 1, 'todos leem a mesma decisão');
  assert.equal((await stockOf(id)).quantity_reserved, 0);
});

test('20 pedidos simultâneos para 5 unidades: 5 reservam e 15 cancelam', async () => {
  const id = await newProduct(A.admin, { stock: 5 });
  const orders = await Promise.all(Array.from({ length: 20 }, () => place(A.admin, [line(id)])));
  const statuses = (await admin('select status from orders where id = any($1)', [orders])).map((r) => r.status);
  assert.equal(statuses.filter((s) => s === 'Pending').length, 5);
  assert.equal(statuses.filter((s) => s === 'Cancelled').length, 15);
  assert.equal((await stockOf(id)).quantity_available, 0);
});

test('10 envios simultâneos com a mesma chave geram um único pedido', async () => {
  const id = await newProduct(A.admin, { stock: 20 });
  const key = randomUUID();
  const ids = await Promise.all(Array.from({ length: 10 }, () => place(A.admin, [line(id)], { key })));
  assert.equal(new Set(ids).size, 1);
  assert.equal((await stockOf(id)).quantity_reserved, 1);
  await rejects(place(A.admin, [line(id, 2)], { key }), { detail: 'idempotency_key_reused', hint: '409' });
  await rejects(place(A.admin, [line(id)], { key: 'x'.repeat(101) }), { detail: 'invalid_idempotency_key' });
});

test('prazos: Pix simulado aprova em 20 s, pendente vence em 30 min e Stripe com referência fica de fora', async () => {
  const id = await newProduct(A.admin, { stock: 10 });
  const run = (orderId) => server('select settle_due_payments($1)', [orderId]);
  const pix = await place(A.admin, [line(id)], { method: 'Pix' });
  await settle(pix, 'Pending');
  await run(pix);
  assert.equal((await orderOf(pix)).status, 'Pending');
  await age(pix, '21 seconds');
  await run(pix);
  assert.equal((await orderOf(pix)).status, 'Confirmed');

  const abandoned = await place(A.admin, [line(id)], { provider: 'Stripe' });
  await age(abandoned, '31 minutes');
  await run(abandoned);
  assert.equal((await orderOf(abandoned)).cancel_reason, 'Pagamento não concluído no prazo.');

  const stripe = await place(A.admin, [line(id)], { provider: 'Stripe' });
  await settle(stripe, 'Pending');
  await age(stripe, '31 minutes');
  await run(stripe);
  assert.equal((await orderOf(stripe)).status, 'Pending');
});

test('busca trata %, _ e \\ escapados como texto e pagina sem repetir', async () => {
  const mark = randomUUID().slice(0, 6);
  for (const name of [`100% ${mark}`, `1000 ${mark}`]) {
    const id = await newProduct(A.admin);
    await user(A.admin, "select update_product($1, $2, null, 1, 'Home', false, 1)", [id, name]);
  }
  const search = async (pattern) => (await user(A.admin, 'select list_products($1, null, null, 100, 0) as page', [pattern]))[0].page;
  assert.equal((await search(`%100\\% ${mark}%`)).total, 1);
  assert.equal((await search(`%${mark.toUpperCase()}%`)).total, 2);
  const pages = await Promise.all([0, 1].map((offset) => user(A.admin, 'select list_products($1, null, null, 1, $2) as page', [`%${mark}%`, offset])));
  assert.equal(new Set(pages.map(([row]) => row.page.items[0].id)).size, 2);
});

test('limite de requisições conta por janela, mesmo em paralelo', async () => {
  const key = `test:${randomUUID()}`;
  const hit = async () => (await server('select hit_rate_limit($1, 3, 60) as ok', [key]))[0].ok;
  const results = await Promise.all(Array.from({ length: 5 }, hit));
  assert.equal(results.filter(Boolean).length, 3);
  await admin("update rate_limits set window_start = now() - interval '61 seconds' where key = $1", [key]);
  assert.equal(await hit(), true);
});
