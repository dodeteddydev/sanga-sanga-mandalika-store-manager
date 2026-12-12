import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import readExcelFile from "read-excel-file/node";
import { createApp } from "./app.ts";
import { createDatabase } from "./database.ts";

test("harga beli disimpan pada produk dan sebagai snapshot penjualan", { skip: !process.env.TEST_DATABASE_URL }, async () => {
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
  let productId: string | undefined;
  try {
    const login = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://example.test" },
      body: JSON.stringify({ username, password: "test-password-123" }),
    });
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    assert(cookie);
    const send = (path: string, method: string, body: object) => fetch(`${base}${path}`, {
      method,
      headers: { "content-type": "application/json", origin: "http://example.test", cookie },
      body: JSON.stringify(body),
    });
    const productData = { name: "=2+2", sku: `TEST-${randomUUID()}`, price: 15000, stock: 5 };
    assert.equal((await send("/api/products", "POST", productData)).status, 400);
    assert.equal((await send("/api/products", "POST", { ...productData, costPrice: "-1" })).status, 400);
    const created = await send("/api/products", "POST", { ...productData, costPrice: "10000.25" });
    assert.equal(created.status, 201);
    const product = (await created.json()).product;
    productId = product.id;
    assert.equal(product.costPrice, "10000.25");

    const duplicate = await send("/api/products", "POST", { ...productData, sku: productData.sku.toLowerCase(), costPrice: 1 });
    assert.equal(duplicate.status, 409);
    assert.equal((await duplicate.json()).message, "SKU produk sudah digunakan.");
    const publicProducts = async () => (await (await fetch(`${base}/api/public/products`)).json()).products;
    assert.equal((await publicProducts()).some((item: { id: string }) => item.id === productId), false);
    assert.equal((await send(`/api/products/${productId}`, "PATCH", { isPublished: true })).status, 200);
    const publicProduct = (await publicProducts()).find((item: { id: string }) => item.id === productId);
    assert(publicProduct);
    assert.deepEqual(Object.keys(publicProduct).sort(), ["description", "id", "name", "price", "sku", "stock"]);
    assert.equal((await send(`/api/products/${productId}`, "PATCH", { stock: 0 })).status, 200);
    assert.equal((await publicProducts()).some((item: { id: string }) => item.id === productId), false);
    const invalidUpdate = await send(`/api/products/${productId}`, "PATCH", { name: "", stock: -1 });
    assert.equal(invalidUpdate.status, 400);
    assert.equal((await invalidUpdate.json()).message, "Nama produk tidak valid.");
    assert.equal((await send(`/api/products/${productId}`, "PATCH", { stock: 5 })).status, 200);

    const invalidSale = await send("/api/sales", "POST", {
      items: [{ productId, quantity: 6 }], paymentMethod: "CASH", paidAmount: 0,
    });
    assert.equal(invalidSale.status, 400);
    assert.match((await invalidSale.json()).message, /Stok .* tidak mencukupi/);
    assert.equal((await db.product.findUniqueOrThrow({ where: { id: productId } })).stock, 5);
    assert.equal(await db.sale.count({ where: { soldById: user.id } }), 0);

    const overpayment = await send("/api/sales", "POST", {
      items: [{ productId, quantity: 1 }], paymentMethod: "CASH", paidAmount: 15001,
    });
    assert.equal(overpayment.status, 400);
    assert.equal((await overpayment.json()).message, "Pembayaran tidak boleh melebihi total.");

    const sale = await send("/api/sales", "POST", {
      items: [{ productId, quantity: 2 }], paymentMethod: "CASH", paidAmount: 0,
    });
    assert.equal(sale.status, 201);
    const savedSale = (await sale.json()).sale;
    const saleId: string = savedSale.id;
    assert.equal((await send(`/api/products/${productId}`, "PATCH", { costPrice: "12000" })).status, 200);
    const item = await db.saleItem.findFirstOrThrow({ where: { saleId } });
    assert.equal(item.unitCost?.toString(), "10000.25");

    await db.product.update({ where: { id: productId }, data: { costPrice: null } });
    const legacyCostSale = await send("/api/sales", "POST", {
      items: [{ productId, quantity: 1 }], paymentMethod: "CASH", paidAmount: 0,
    });
    assert.equal(legacyCostSale.status, 201);
    const legacySaleId: string = (await legacyCostSale.json()).sale.id;
    assert.equal((await db.saleItem.findFirstOrThrow({ where: { saleId: legacySaleId } })).unitCost, null);
    await db.sale.update({ where: { id: saleId }, data: { soldAt: new Date("2025-03-15T00:00:00") } });
    await db.sale.update({ where: { id: legacySaleId }, data: { soldAt: new Date("2025-03-15T23:59:59") } });
    const reportUrl = `${base}/api/dashboard/period?start=2025-03-15&end=2025-03-15`;
    assert.equal((await fetch(reportUrl)).status, 401);
    const reportResponse = await fetch(reportUrl, { headers: { cookie } });
    assert.equal(reportResponse.status, 200);
    const report = await reportResponse.json();
    assert.equal(report.saleCount, 2);
    assert.equal(report.knownCount, 1);
    assert.equal(report.revenue, "45000");
    assert.equal(report.knownRevenue, "30000");
    assert.equal(report.grossProfit, "9999.5");
    const empty = await (await fetch(`${base}/api/dashboard/period?start=2025-03-16&end=2025-03-16`, { headers: { cookie } })).json();
    assert.equal(empty.saleCount, 0);
    assert.equal(empty.grossProfit, null);
    await db.sale.create({ data: {
      invoiceNumber: `LOSS-${randomUUID().slice(0, 20)}`,
      soldById: user.id,
      subtotal: 2000, discount: 1000, total: 1000, paidAmount: 1000,
      status: "PAID", paymentMethod: "CASH",
      notes: "",
      soldAt: new Date("2025-03-16T12:00:00"),
      items: { create: [{ productId: product.id, quantity: 1, unitPrice: 2000, unitCost: 1500, subtotal: 2000 }] },
    } });
    const loss = await (await fetch(`${base}/api/dashboard/period?start=2025-03-16&end=2025-03-16`, { headers: { cookie } })).json();
    assert.equal(loss.grossProfit, "-500");
    assert.equal((await fetch(`${base}/api/dashboard/period?start=2025-02-30&end=2025-03-01`, { headers: { cookie } })).status, 400);
    const search = await fetch(`${base}/api/sales?search=${savedSale.invoiceNumber}`, { headers: { cookie } });
    const found = await search.json();
    assert.equal(found.total, 1);
    assert.equal(found.sales[0].id, saleId);
    const invoicePrefix = `FILTER-${randomUUID().slice(0, 20)}`;
    await db.sale.createMany({ data: Array.from({ length: 21 }, (_, index) => ({
      invoiceNumber: `${invoicePrefix}-${index}`,
      soldById: user.id,
      status: "PAID",
      subtotal: 100,
      total: 100,
      paidAmount: 100,
      paymentMethod: "CASH",
      notes: "",
      soldAt: new Date("2026-04-15T12:00:00"),
    })) });
    const query = `search=${invoicePrefix}&start=2026-04-15&end=2026-04-15`;
    const firstPage = await (await fetch(`${base}/api/sales?${query}`, { headers: { cookie } })).json();
    const secondPage = await (await fetch(`${base}/api/sales?${query}&page=2`, { headers: { cookie } })).json();
    assert.equal(firstPage.total, 21);
    assert.equal(firstPage.sales.length, 20);
    assert.equal(secondPage.sales.length, 1);
    const exportPath = `/api/sales/export?${query}`;
    assert.equal((await fetch(`${base}${exportPath}`)).status, 401);
    assert.equal((await getExport("start=2026-02-30&end=2026-03-01")).status, 400);
    assert.equal((await getExport("start=2026-04-15")).status, 400);
    assert.equal((await getExport("start=2026-04-16&end=2026-04-15")).status, 400);
    const response = await getExport(query);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /spreadsheetml\.sheet/);
    assert.match(response.headers.get("content-disposition") ?? "", /penjualan-2026-04-15-2026-04-15\.xlsx/);
    const sheets = await readExcelFile(Buffer.from(await response.arrayBuffer()));
    assert.deepEqual(sheets.map((sheet) => sheet.sheet), ["Ringkasan penjualan", "Detail produk"]);
    assert.equal(sheets[0]?.data.length, 22);
    assert.equal(sheets[1]?.data.length, 1);
    assert.equal(sheets[0]?.data[1]?.[0], "2026-04-15");
    assert.equal(sheets[0]?.data[1]?.[5], 100);
    assert.equal(sheets[0]?.data[1]?.[7], 0);

    const withItems = await getExport("start=2025-03-15&end=2025-03-15");
    const itemSheets = await readExcelFile(Buffer.from(await withItems.arrayBuffer()));
    assert.equal(itemSheets[0]?.data.length, 3);
    assert.equal(itemSheets[1]?.data.length, 3);
    assert.equal(itemSheets[1]?.data[1]?.[1], "=2+2");
    assert.equal(typeof itemSheets[1]?.data[1]?.[3], "number");
    const emptyExport = await getExport("start=2025-03-14&end=2025-03-14");
    const emptySheets = await readExcelFile(Buffer.from(await emptyExport.arrayBuffer()));
    assert.deepEqual(emptySheets.map((sheet) => sheet.data.length), [1, 1]);
    const outsideRange = await (await fetch(`${base}/api/sales?search=${invoicePrefix}&end=2026-04-14`, { headers: { cookie } })).json();
    assert.equal(outsideRange.total, 0);
    assert.equal((await fetch(`${base}/api/sales?start=2026-02-30`, { headers: { cookie } })).status, 400);
    assert.equal((await fetch(`${base}/api/sales?start=2026-12-02&end=2026-12-01`, { headers: { cookie } })).status, 400);
    assert.equal((await fetch(`${base}/api/sales?page=0`, { headers: { cookie } })).status, 400);

    function getExport(params: string) {
      return fetch(`${base}/api/sales/export?${params}`, { headers: { cookie } });
    }
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await db.sale.deleteMany({ where: { soldById: user.id } });
    if (productId) await db.product.delete({ where: { id: productId } });
    await db.user.delete({ where: { id: user.id } });
    await db.$disconnect();
  }
});
