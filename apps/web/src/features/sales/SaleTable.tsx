import { money } from "../../shared/money";
import type { Sale } from "./types";

export function SaleTable({ sales }: { sales: Sale[] }) {
  return (
    <div className="table-wrap">
      <table><thead><tr><th>Invoice</th><th>Pembeli</th><th>Total</th><th>Status</th></tr></thead>
        <tbody>{sales.length === 0 && <tr className="empty-row"><td colSpan={4}>Belum ada penjualan yang ditampilkan.</td></tr>}
          {sales.map((sale) => (
          <tr key={sale.id}><td data-label="Invoice">{sale.invoiceNumber}</td>
            <td data-label="Pembeli">{sale.customer?.name ?? "Pembeli umum"}</td>
            <td data-label="Total">{money(sale.total)}</td>
            <td data-label="Status"><span className={`badge ${sale.status.toLowerCase()}`}>
              {sale.status === "PAID" ? "Lunas" : sale.status === "PARTIAL" ? "Sebagian" : "Berhutang"}
            </span></td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}
