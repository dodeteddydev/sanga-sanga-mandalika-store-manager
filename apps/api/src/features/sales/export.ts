import writeExcelFile from "write-excel-file/node";
import type { Row } from "write-excel-file/node";
import { PublicError } from "../../shared/public-error.ts";
import type { listSalesForExport } from "./service.ts";

const maxDataRows = 1_048_575;
const currencyFormat = "#,##0.00";

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function header(names: string[]): Row {
  return names.map((value) => ({ value, fontWeight: "bold", backgroundColor: "#DDEFE4" }));
}

function amount(value: { toString(): string }) {
  return { value: Number(value.toString()), format: currencyFormat };
}

export async function createSalesWorkbook(sales: Awaited<ReturnType<typeof listSalesForExport>>) {
  if (sales.length > maxDataRows || sales.reduce((count, sale) => count + sale.items.length, 0) > maxDataRows) {
    throw new PublicError(400, "Data melebihi batas baris Excel. Pilih periode yang lebih pendek.");
  }
  const summary: Row[] = [header([
    "Tanggal", "Invoice", "Pembeli", "Subtotal", "Diskon", "Total",
    "Dibayar", "Sisa piutang", "Status", "Metode pembayaran",
  ])];
  const details: Row[] = [header(["Invoice", "Produk", "SKU", "Jumlah", "Harga satuan", "Subtotal"])];
  for (const sale of sales) {
    summary.push([
      localDate(sale.soldAt), sale.invoiceNumber, sale.customer?.name ?? "Pembeli umum",
      amount(sale.subtotal), amount(sale.discount), amount(sale.total), amount(sale.paidAmount),
      amount(sale.total.minus(sale.paidAmount)),
      sale.status === "PAID" ? "Lunas" : sale.status === "PARTIAL" ? "Sebagian" : "Berhutang",
      sale.paymentMethod === "CASH" ? "Tunai" : "Transfer",
    ]);
    for (const item of sale.items) {
      details.push([sale.invoiceNumber, item.product.name, item.product.sku, item.quantity, amount(item.unitPrice), amount(item.subtotal)]);
    }
  }
  return writeExcelFile([
    { sheet: "Ringkasan penjualan", data: summary, columns: [14, 26, 28, 17, 17, 17, 17, 17, 14, 20].map((width) => ({ width })) },
    { sheet: "Detail produk", data: details, columns: [26, 28, 20, 12, 17, 17].map((width) => ({ width })) },
  ]).toBuffer();
}
