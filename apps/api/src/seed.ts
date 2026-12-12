import bcrypt from "bcryptjs";
import { createDatabase } from "./database.ts";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL wajib diatur.");

const db = createDatabase(databaseUrl);
const testPassword = "TokoSanga123!";

try {
  const passwordHash = await bcrypt.hash(testPassword, 12);
  const users = await Promise.all([
    db.user.upsert({
      where: { username: "admin" },
      update: { name: "Administrator", passwordHash },
      create: { name: "Administrator", username: "admin", passwordHash },
    }),
    db.user.upsert({
      where: { username: "ayah" },
      update: { name: "Ayah", passwordHash },
      create: { name: "Ayah", username: "ayah", passwordHash },
    }),
    db.user.upsert({
      where: { username: "ibu" },
      update: { name: "Ibu", passwordHash },
      create: { name: "Ibu", username: "ibu", passwordHash },
    }),
  ]);
  const [admin, ayah, ibu] = users;

  const customers = await Promise.all([
    db.customer.upsert({
      where: { phone: "6281111111111" },
      update: { name: "Budi Santoso", address: "Cakranegara", type: "REGULAR", notes: "Pelanggan reguler" },
      create: { name: "Budi Santoso", phone: "6281111111111", address: "Cakranegara", type: "REGULAR", notes: "Pelanggan reguler" },
    }),
    db.customer.upsert({
      where: { phone: "6282222222222" },
      update: { name: "Toko Melati", address: "Mandalika", type: "RESELLER", notes: "Reseller sembako" },
      create: { name: "Toko Melati", phone: "6282222222222", address: "Mandalika", type: "RESELLER", notes: "Reseller sembako" },
    }),
    db.customer.upsert({
      where: { phone: "6283333333333" },
      update: { name: "Siti Aminah", address: "Sanga-Sanga", type: "REGULAR", notes: "Sering berbelanja harian" },
      create: { name: "Siti Aminah", phone: "6283333333333", address: "Sanga-Sanga", type: "REGULAR", notes: "Sering berbelanja harian" },
    }),
  ]);

  const products = await Promise.all([
    db.product.upsert({
      where: { sku: "BERAS-5KG" },
      update: { name: "Beras 5 kg", description: "Beras kemasan 5 kilogram", price: 75000, stock: 40, isPublished: true },
      create: { name: "Beras 5 kg", sku: "BERAS-5KG", description: "Beras kemasan 5 kilogram", price: 75000, stock: 40, isPublished: true },
    }),
    db.product.upsert({
      where: { sku: "MINYAK-2L" },
      update: { name: "Minyak Goreng 2 liter", description: "Minyak goreng kemasan botol", price: 36000, stock: 25, isPublished: true },
      create: { name: "Minyak Goreng 2 liter", sku: "MINYAK-2L", description: "Minyak goreng kemasan botol", price: 36000, stock: 25, isPublished: true },
    }),
    db.product.upsert({
      where: { sku: "GULA-1KG" },
      update: { name: "Gula Pasir 1 kg", description: "Gula pasir kemasan 1 kilogram", price: 18500, stock: 4, isPublished: true },
      create: { name: "Gula Pasir 1 kg", sku: "GULA-1KG", description: "Gula pasir kemasan 1 kilogram", price: 18500, stock: 4, isPublished: true },
    }),
    db.product.upsert({
      where: { sku: "TEH-50S" },
      update: { name: "Teh Celup 50 kantong", description: "Teh celup kemasan isi 50", price: 22000, stock: 18, isPublished: false },
      create: { name: "Teh Celup 50 kantong", sku: "TEH-50S", description: "Teh celup kemasan isi 50", price: 22000, stock: 18, isPublished: false },
    }),
  ]);

  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);

  await db.sale.upsert({
    where: { invoiceNumber: "DUMMY-INV-001" },
    update: {},
    create: {
      invoiceNumber: "DUMMY-INV-001",
      customerId: customers[0].id,
      soldById: admin.id,
      status: "PAID",
      subtotal: 111000,
      discount: 1000,
      total: 110000,
      paidAmount: 110000,
      paymentMethod: "CASH",
      notes: "Data penjualan dummy",
      soldAt: now,
      items: {
        create: [
          { productId: products[0].id, quantity: 1, unitPrice: 75000, subtotal: 75000 },
          { productId: products[1].id, quantity: 1, unitPrice: 36000, subtotal: 36000 },
        ],
      },
    },
  });

  await db.sale.upsert({
    where: { invoiceNumber: "DUMMY-INV-002" },
    update: {},
    create: {
      invoiceNumber: "DUMMY-INV-002",
      customerId: customers[1].id,
      soldById: ibu.id,
      status: "PARTIAL",
      subtotal: 150000,
      discount: 0,
      total: 150000,
      paidAmount: 100000,
      paymentMethod: "TRANSFER",
      notes: "Data penjualan kredit dummy",
      soldAt: yesterday,
      items: {
        create: [
          { productId: products[0].id, quantity: 2, unitPrice: 75000, subtotal: 150000 },
        ],
      },
    },
  });

  await db.sale.upsert({
    where: { invoiceNumber: "DUMMY-INV-003" },
    update: {},
    create: {
      invoiceNumber: "DUMMY-INV-003",
      customerId: customers[2].id,
      soldById: ayah.id,
      status: "UNPAID",
      subtotal: 18500,
      discount: 0,
      total: 18500,
      paidAmount: 0,
      paymentMethod: "CASH",
      notes: "Data penjualan berhutang dummy",
      soldAt: yesterday,
      items: {
        create: [
          { productId: products[2].id, quantity: 1, unitPrice: 18500, subtotal: 18500 },
        ],
      },
    },
  });

  const existingLoan = await db.cashTransaction.findFirst({
    where: { description: "Dummy pinjaman Ibu" },
  });
  if (!existingLoan) {
    const loan = await db.cashTransaction.create({
      data: {
        type: "OWNER_LOAN",
        amount: 500000,
        description: "Dummy pinjaman Ibu",
        borrowerId: ibu.id,
        createdById: admin.id,
        occurredAt: yesterday,
      },
    });
    await db.cashRepayment.create({
      data: {
        transactionId: loan.id,
        amount: 200000,
        note: "Dummy pembayaran sebagian",
        createdById: admin.id,
        paidAt: now,
      },
    });
  }

  await db.cashTransaction.upsert({
    where: { id: "DUMMY-WITHDRAWAL-001" },
    update: { amount: 300000, description: "Dummy pengambilan Ayah", borrowerId: null, createdById: ayah.id, occurredAt: yesterday },
    create: { id: "DUMMY-WITHDRAWAL-001", type: "OWNER_WITHDRAWAL", amount: 300000, description: "Dummy pengambilan Ayah", createdById: ayah.id, occurredAt: yesterday },
  });

  console.log("Seeder dummy berhasil.");
  console.log("Akun uji:");
  console.log("  admin  / TokoSanga123!");
  console.log("  ayah   / TokoSanga123!");
  console.log("  ibu    / TokoSanga123!");
  console.log("Data pembeli, produk, penjualan, pinjaman, dan pengambilan telah dibuat.");
} finally {
  await db.$disconnect();
}
