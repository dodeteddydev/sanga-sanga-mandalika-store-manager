import { confirm, password } from "@inquirer/prompts";
import bcrypt from "bcryptjs";
import { createDatabase } from "./database.ts";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL wajib diatur.");

const accounts = [
  { name: "Dode Teddy", username: "dodeteddy" },
  { name: "Dodek Marley", username: "dodekmarley" },
  { name: "Gek Puput", username: "gekpuput" },
];
const oldUsernames = ["admin", "ayah", "ibu"];
const db = createDatabase(databaseUrl);

try {
  const oldUsers = await db.user.findMany({
    where: { username: { in: oldUsernames } },
    select: { id: true, username: true },
    orderBy: { username: "asc" },
  });
  const oldIds = oldUsers.map((user) => user.id);
  const transactionFilter = { OR: [{ createdById: { in: oldIds } }, { borrowerId: { in: oldIds } }] };
  const repaymentFilter = { OR: [{ createdById: { in: oldIds } }, { transaction: transactionFilter }] };
  const counts = {
    sales: await db.sale.count({ where: { soldById: { in: oldIds } } }),
    transactions: await db.cashTransaction.count({ where: transactionFilter }),
    repayments: await db.cashRepayment.count({ where: repaymentFilter }),
  };

  console.log(`Akun lama: ${oldUsers.map((user) => user.username).join(", ") || "tidak ada"}.`);
  console.log(`Akan dihapus: ${counts.sales} penjualan, ${counts.transactions} catatan uang keluar, ${counts.repayments} pelunasan.`);
  console.log("Penghapusan permanen; stok produk tidak dikembalikan. Akun yang sudah ada akan diperbarui dan sesi loginnya berakhir.");
  if (!await confirm({ message: "Lanjutkan migrasi data ini?", default: false })) {
    console.log("Migrasi dibatalkan; tidak ada perubahan.");
  } else {
    const credentials: { name: string; username: string; passwordHash: string }[] = [];
    for (const account of accounts) {
      const secret = await password({ message: `Kata sandi ${account.username}:`, mask: "*" });
      if (secret.length < 8 || Buffer.byteLength(secret, "utf8") > 72) {
        throw new Error("Kata sandi harus minimal 8 karakter dan maksimal 72 byte.");
      }
      const confirmation = await password({ message: `Ulangi kata sandi ${account.username}:`, mask: "*" });
      if (secret !== confirmation) throw new Error(`Kata sandi ${account.username} tidak cocok; tidak ada perubahan.`);
      credentials.push({ ...account, passwordHash: await bcrypt.hash(secret, 12) });
    }

    await db.$transaction(async (tx) => {
      const currentOldUsers = await tx.user.findMany({
        where: { username: { in: oldUsernames } }, select: { id: true, username: true }, orderBy: { username: "asc" },
      });
      const currentCounts = {
        sales: await tx.sale.count({ where: { soldById: { in: oldIds } } }),
        transactions: await tx.cashTransaction.count({ where: transactionFilter }),
        repayments: await tx.cashRepayment.count({ where: repaymentFilter }),
      };
      if (JSON.stringify(currentOldUsers) !== JSON.stringify(oldUsers) || JSON.stringify(currentCounts) !== JSON.stringify(counts)) {
        throw new Error("Data akun lama berubah. Jalankan kembali migrasi dan periksa jumlah data.");
      }
      for (const account of credentials) {
        const user = await tx.user.upsert({
          where: { username: account.username },
          create: account,
          update: { name: account.name, passwordHash: account.passwordHash },
        });
        await tx.session.deleteMany({ where: { userId: user.id } });
      }
      await tx.cashRepayment.deleteMany({ where: repaymentFilter });
      await tx.cashTransaction.deleteMany({ where: transactionFilter });
      await tx.sale.deleteMany({ where: { soldById: { in: oldIds } } });
      await tx.user.deleteMany({ where: { id: { in: oldIds } } });
    });
    console.log("Migrasi pengguna berhasil.");
  }
} finally {
  await db.$disconnect();
}
