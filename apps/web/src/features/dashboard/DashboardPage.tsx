import { money } from "../../shared/money";
import { SaleTable } from "../sales/SaleTable";
import type { Sale } from "../sales/types";
import { PeriodComparison } from "./PeriodComparison";
import type { Dashboard } from "./types";

export function DashboardPage({ dashboard, recentSales }: { dashboard: Dashboard; recentSales: Sale[] }) {
  return (
    <>
      <section className="stats">
        <article><span>Penjualan hari ini</span><strong>{money(dashboard.salesTodayTotal)}</strong><small>{dashboard.salesTodayCount} transaksi</small></article>
        <article><span>Piutang pelanggan</span><strong>{money(dashboard.receivableTotal)}</strong><small>Belum lunas</small></article>
        <article><span>Jumlah pembeli</span><strong>{dashboard.customerCount}</strong><small>Reguler & reseller</small></article>
        <article><span>Produk stok rendah</span><strong>{dashboard.lowStock}</strong><small>Stok 5 atau kurang</small></article>
      </section>
      <PeriodComparison />
      <section className="card table-card">
        <h2>Penjualan terbaru</h2>
        <SaleTable sales={recentSales} />
      </section>
    </>
  );
}
