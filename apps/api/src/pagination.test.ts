import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import { createApp } from "./app.ts";
import { createDatabase } from "./database.ts";

test("pembeli, produk, dan keuangan dibatasi per halaman tanpa mengubah total", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const db = createDatabase(process.env.TEST_DATABASE_URL!);
  const key = randomUUID().replaceAll("-", "").slice(0, 16);
  const user = await db.user.create({
    data: { name: "Pengguna Uji", username: `test-${key}`, passwordHash: await bcrypt.hash("test-password-123", 12) },
  });

  const server = createApp(db, "http://example.test", false).listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}`;
  try {
    await db.customer.createMany({ data: Array.from({ length: 23 }, (_, i) => ({
      name: `${key} pembeli ${String(i).padStart(2, "0")}`,
      phone: `${key}${String(i).padStart(2, "0")}`,
      type: "REGULAR",
      address: "", notes: "",
    })) });
    await db.product.createMany({ data: Array.from({ length: 23 }, (_, i) => ({
      name: `${key} produk ${String(i).padStart(2, "0")}`,
      sku: `${key}-${String(i).padStart(2, "0")}`,
      price: 2000, costPrice: 1000, stock: 10, description: "",
    })) });
    await db.cashTransaction.createMany({ data: Array.from({ length: 23 }, (_, i) => ({
      type: i < 12 ? "OWNER_LOAN" : "OWNER_WITHDRAWAL",
      amount: i < 12 ? 1000 : 100,
      borrowerId: i < 12 ? user.id : null,
      createdById: user.id,
      description: "",
    })) });
    const loan = await db.cashTransaction.findFirstOrThrow({ where: { createdById: user.id, type: "OWNER_LOAN" } });
    await db.cashRepayment.create({ data: { transactionId: loan.id, amount: 300, createdById: user.id, note: "" } });
    await db.cashRepayment.createMany({ data: Array.from({ length: 23 }, () => ({
      transactionId: loan.id, amount: 10, createdById: user.id, note: "",
    })) });

    const login = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://example.test" },
      body: JSON.stringify({ username: user.username, password: "test-password-123" }),
    });
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    assert(cookie);
    for (const [path, field] of [["customers", "customers"], ["products", "products"]] as const) {
      assert.equal((await fetch(`${base}/api/${path}`)).status, 401);
      const first = await (await fetch(`${base}/api/${path}?search=${key}`, { headers: { cookie } })).json();
      const second = await (await fetch(`${base}/api/${path}?search=${key}&page=2`, { headers: { cookie } })).json();
      assert.equal(first.total, 23);
      assert.equal(first[field].length, 20);
      assert.equal(second[field].length, 3);
      const lookup = await (await fetch(`${base}/api/${path}?search=${key}%20${path === "customers" ? "pembeli" : "produk"}%2022`, { headers: { cookie } })).json();
      assert.equal(lookup.total, 1);
      assert.equal((await fetch(`${base}/api/${path}?page=0`, { headers: { cookie } })).status, 400);
    }

    const phone = BigInt(`0x${key}`).toString().padStart(20, "0");
    const createCustomer = () => fetch(`${base}/api/customers`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://example.test", cookie },
      body: JSON.stringify({ name: ` ${key} pembeli baru `, phone: ` ${phone} `, type: "REGULAR" }),
    });
    const customer = await createCustomer();
    assert.equal(customer.status, 201);
    assert.equal((await customer.json()).customer.phone, phone);
    const duplicateCustomer = await createCustomer();
    assert.equal(duplicateCustomer.status, 409);
    assert.equal((await duplicateCustomer.json()).message, "Nomor telepon pembeli sudah tercatat.");

    const cashFirst = await (await fetch(`${base}/api/cash/summary?page=1`, { headers: { cookie } })).json();
    const cashSecond = await (await fetch(`${base}/api/cash/summary?page=2`, { headers: { cookie } })).json();
    assert.equal(cashFirst.total, 23);
    assert.equal(cashFirst.transactions.length, 20);
    assert.equal(cashSecond.transactions.length, 3);
    assert.deepEqual(cashFirst.totals, cashSecond.totals);
    assert.equal(Number(cashFirst.totals.withdrawal), 1100);
    assert.equal(Number(cashFirst.totals.loan), 12000);
    assert.equal(Number(cashFirst.totals.repaid), 530);
    assert.equal(Number(cashFirst.totals.outstanding), 11470);
    assert.equal([...cashFirst.transactions, ...cashSecond.transactions].find((item) => item.id === loan.id).paidAmount, "530");
    assert.equal((await fetch(`${base}/api/cash/summary?page=0`, { headers: { cookie } })).status, 400);
    const historyPath = `${base}/api/cash/transactions/${loan.id}/repayments`;
    assert.equal((await fetch(historyPath)).status, 401);
    const history1 = await (await fetch(historyPath, { headers: { cookie } })).json();
    const history2 = await (await fetch(`${historyPath}?page=2`, { headers: { cookie } })).json();
    assert.equal(history1.total, 24);
    assert.equal(history1.repayments.length, 20);
    assert.equal(history2.repayments.length, 4);
    assert.equal((await fetch(`${base}/api/cash/transactions/tidak-ada/repayments`, { headers: { cookie } })).status, 404);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await db.cashTransaction.deleteMany({ where: { createdById: user.id } });
    await db.customer.deleteMany({ where: { name: { startsWith: key } } });
    await db.product.deleteMany({ where: { sku: { startsWith: key } } });
    await db.user.delete({ where: { id: user.id } });
    await db.$disconnect();
  }
});

test("pencatatan dan pelunasan pinjaman mempertahankan kontrak API", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const db = createDatabase(process.env.TEST_DATABASE_URL!);
  const username = `test-${randomUUID()}`;
  const user = await db.user.create({
    data: { name: "Pengguna Uji", username, passwordHash: await bcrypt.hash("test-password-123", 12) },
  });
  const server = createApp(db, "http://example.test", false).listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}`;
  try {
    const unauthorized = await fetch(`${base}/api/cash/transactions`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://example.test" },
      body: JSON.stringify({ type: "OWNER_WITHDRAWAL", amount: 100 }),
    });
    assert.equal(unauthorized.status, 401);
    const login = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://example.test" },
      body: JSON.stringify({ username, password: "test-password-123" }),
    });
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    assert(cookie);
    const post = (path: string, body: object) => fetch(`${base}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://example.test", cookie },
      body: JSON.stringify(body),
    });

    const missingBorrower = await post("/api/cash/transactions", { type: "OWNER_LOAN", amount: 1000 });
    assert.equal(missingBorrower.status, 400);
    assert.equal((await missingBorrower.json()).message, "Peminjam wajib dipilih untuk pencatatan pinjaman.");
    const invalidBorrower = await post("/api/cash/transactions", {
      type: "OWNER_LOAN", amount: 1000, borrowerId: "tidak-ada", occurredAt: "salah",
    });
    assert.equal(invalidBorrower.status, 400);
    assert.equal((await invalidBorrower.json()).message, "Peminjam tidak ditemukan.");
    const invalidDate = await post("/api/cash/transactions", {
      type: "OWNER_LOAN", amount: 1000, borrowerId: user.id, occurredAt: "salah",
    });
    assert.equal(invalidDate.status, 400);
    assert.equal((await invalidDate.json()).message, "Tanggal pencatatan tidak valid.");

    const loan = await post("/api/cash/transactions", {
      type: "OWNER_LOAN", amount: 1000, borrowerId: user.id, occurredAt: "2025-03-15",
    });
    assert.equal(loan.status, 201);
    const transaction = (await loan.json()).transaction;
    assert.equal(transaction.borrower.id, user.id);
    const path = `/api/cash/transactions/${transaction.id}/repayments`;
    const excess = await post(path, { amount: 1001 });
    assert.equal(excess.status, 400);
    assert.match((await excess.json()).message, /Pelunasan melebihi sisa pinjaman/);
    assert.equal(await db.cashRepayment.count({ where: { transactionId: transaction.id } }), 0);

    const repayment = await post(path, { amount: 400, note: " Cicilan " });
    assert.equal(repayment.status, 201);
    assert.equal((await repayment.json()).repayment.note, "Cicilan");
    const history = await fetch(`${base}${path}`, { headers: { cookie } });
    const historyData = await history.json();
    assert.equal(historyData.total, 1);
    assert.equal(historyData.repayments[0].amount, "400");
    const missing = await post("/api/cash/transactions/tidak-ada/repayments", { amount: 1 });
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).message, "Pencatatan pinjaman tidak ditemukan.");
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await db.cashTransaction.deleteMany({ where: { createdById: user.id } });
    await db.user.delete({ where: { id: user.id } });
    await db.$disconnect();
  }
});
