import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import { createApp } from "./app.ts";
import { createDatabase } from "./database.ts";

test("saldo awal, pembelian, biaya, dan pembayaran dihitung bersama tanpa menggandakan stok", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const db = createDatabase(process.env.TEST_DATABASE_URL!);
  const username = `test-${randomUUID()}`;
  const user = await db.user.create({
    data: { name: "Pengguna Uji", username, passwordHash: await bcrypt.hash("test-password-123", 12) },
  });
  const product = await db.product.create({
    data: { name: "Produk Uji Saldo", sku: `BAL-${randomUUID()}`, price: 1000, costPrice: 75, stock: 2, description: "" },
  });
  const server = createApp(db, "http://example.test", false).listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}`;
  try {
    assert.equal((await fetch(`${base}/api/cash/balance`)).status, 401);
    const login = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://example.test" },
      body: JSON.stringify({ username, password: "test-password-123" }),
    });
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    assert(cookie);
    const get = (path: string) => fetch(`${base}${path}`, { headers: { cookie } });
    const send = (path: string, method: "POST" | "PUT", body: object) => fetch(`${base}${path}`, {
      method,
      headers: { "content-type": "application/json", origin: "http://example.test", cookie },
      body: JSON.stringify(body),
    });

    assert.deepEqual(await (await get("/api/cash/balance")).json(), { opening: null, balance: null });
    assert.equal((await send("/api/cash/opening", "PUT", { amount: "1000", startsAt: "2021-02-30" })).status, 400);
    assert.equal((await send("/api/cash/opening", "PUT", { amount: "1000", startsAt: "2021-01-01" })).status, 200);
    const tooLarge = await send("/api/cash/purchases", "POST", {
      productId: product.id, quantity: 2, unitCost: "9999999999999.99", occurredAt: "2021-01-02",
    });
    assert.equal(tooLarge.status, 400);
    assert.equal((await send("/api/cash/purchases", "POST", {
      productId: "tidak-ada", quantity: 1, unitCost: "1", occurredAt: "2021-01-02",
    })).status, 400);
    assert.equal((await send("/api/cash/purchases", "POST", {
      productId: product.id, quantity: true, unitCost: "1", occurredAt: "2021-01-02",
    })).status, 400);
    assert.equal((await db.product.findUniqueOrThrow({ where: { id: product.id } })).stock, 2);

    const purchase = await send("/api/cash/purchases", "POST", {
      productId: product.id, quantity: 2, unitCost: "100", occurredAt: "2021-01-02",
    });
    assert.equal(purchase.status, 201);
    assert.equal((await purchase.json()).purchase.total, "200");
    const oldPurchase = await send("/api/cash/purchases", "POST", {
      productId: product.id, quantity: 1, unitCost: "50", occurredAt: "2020-12-31",
    });
    assert.equal(oldPurchase.status, 201);
    const updatedProduct = await db.product.findUniqueOrThrow({ where: { id: product.id } });
    assert.equal(updatedProduct.stock, 5);
    assert.equal(updatedProduct.costPrice?.toString(), "100");
    assert.equal((await send("/api/cash/expenses", "POST", {
      amount: "25", occurredAt: "2021-01-01", description: "Listrik",
    })).status, 201);
    assert.equal((await send("/api/cash/expenses", "POST", {
      amount: "0", occurredAt: "2021-01-01",
    })).status, 400);
    for (const [amount, occurredAt] of [[80, "2021-01-01"], [500, "2020-12-31"]] as const) {
      assert.equal((await send("/api/cash/transactions", "POST", {
        type: "OWNER_WITHDRAWAL", amount, occurredAt,
      })).status, 201);
    }
    const loan = await send("/api/cash/transactions", "POST", {
      type: "OWNER_LOAN", amount: 40, borrowerId: user.id, occurredAt: "2021-01-01",
    });
    assert.equal(loan.status, 201);
    const transaction = (await loan.json()).transaction;
    assert.equal((await send(`/api/cash/transactions/${transaction.id}/repayments`, "POST", { amount: 10 })).status, 201);
    for (const paidAmount of [75, 0]) {
      assert.equal((await send("/api/sales", "POST", {
        items: [{ productId: product.id, quantity: 1 }], paidAmount, paymentMethod: "CASH",
      })).status, 201);
    }

    const result = await (await get("/api/cash/balance")).json();
    assert.equal(result.opening.startsOn, "2021-01-01");
    assert.equal(result.balance, "740");
    assert.deepEqual(result.totals, { sales: "75", repayments: "10", ownerOut: "120", expenses: "25", purchases: "200" });
    assert.equal((await (await get("/api/cash/expenses")).json()).expenses[0].occurredOn, "2021-01-01");
    const history = await (await get("/api/cash/purchases")).json();
    assert.equal(history.total, 2);
    assert.equal(history.purchases[0].product.id, product.id);
    assert.equal((await send("/api/cash/opening", "PUT", { amount: "1000", startsAt: "2021-01-02" })).status, 200);
    assert.equal((await (await get("/api/cash/balance")).json()).balance, "885");
    assert.equal((await send("/api/cash/expenses", "POST", {
      amount: "1000", occurredAt: "2021-01-02",
    })).status, 201);
    assert.equal((await (await get("/api/cash/balance")).json()).balance, "-115");
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await db.cashOpening.deleteMany({ where: { updatedById: user.id } });
    await db.operatingExpense.deleteMany({ where: { createdById: user.id } });
    await db.stockPurchase.deleteMany({ where: { createdById: user.id } });
    await db.cashTransaction.deleteMany({ where: { createdById: user.id } });
    await db.sale.deleteMany({ where: { soldById: user.id } });
    await db.product.delete({ where: { id: product.id } });
    await db.user.delete({ where: { id: user.id } });
    await db.$disconnect();
  }
});
