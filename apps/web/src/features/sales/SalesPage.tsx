import { useState } from "react";
import { request, errorMessage } from "../../shared/api";
import { Pagination } from "../../shared/Pagination";
import type { RunLoadAction } from "../../shared/feature-actions";
import { useToast } from "../../shared/toast";
import { SaleForm } from "./SaleForm";
import { SaleTable } from "./SaleTable";
import type { useSales } from "./useSales";

export function SalesPage({ feature, busy, runLoadAction, setError, refreshAfterSave }: {
  feature: ReturnType<typeof useSales>;
  busy: boolean;
  runLoadAction: RunLoadAction;
  setError: (message: string) => void;
  refreshAfterSave: (message: string) => Promise<void>;
}) {
  const { sales, salesPage, salesTotal, salesFilter, setSalesFilter, appliedSalesFilter, loadSales } = feature;
  const [exporting, setExporting] = useState(false);
  const notify = useToast();

  async function exportSales() {
    setExporting(true);
    setError("");
    try {
      const params = new URLSearchParams(salesFilter);
      const response = await request(`/api/sales/export?${params}`);
      if (!response.ok) throw new Error(await errorMessage(response));
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `penjualan-${salesFilter.start}-${salesFilter.end}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify("success", "File Excel penjualan berhasil diunduh.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Ekspor penjualan tidak berhasil.");
    } finally {
      setExporting(false);
    }
  }
  return (
    <div className="grid-two">
      <SaleForm
        busy={busy}
        onSaved={async () => { setError(""); await refreshAfterSave("Penjualan berhasil disimpan."); }}
        onError={setError}
      />
      <section className="card table-card">
        <h2>Riwayat penjualan</h2>
        <form onSubmit={(event) => {
          event.preventDefault();
          void runLoadAction(() => loadSales(1, salesFilter), "Filter penjualan diterapkan.");
        }}>
          <label htmlFor="sales-search">Cari invoice atau pembeli</label>
          <input id="sales-search" value={salesFilter.search} onChange={(event) => setSalesFilter({ ...salesFilter, search: event.target.value })} />
          <label htmlFor="sales-start">Dari tanggal</label>
          <input id="sales-start" type="date" value={salesFilter.start} onChange={(event) => setSalesFilter({ ...salesFilter, start: event.target.value })} />
          <label htmlFor="sales-end">Sampai tanggal</label>
          <input id="sales-end" type="date" value={salesFilter.end} onChange={(event) => setSalesFilter({ ...salesFilter, end: event.target.value })} />
          <button type="submit">Terapkan filter</button>
          <button type="button" className="secondary" disabled={busy || exporting || !salesFilter.start || !salesFilter.end}
            onClick={() => void exportSales()} aria-describedby="sales-export-help">
            {exporting ? "Menyiapkan Excel..." : "Unduh Excel"}
          </button>
          <p id="sales-export-help" className="field-help">Pilih tanggal awal dan akhir. Unduhan menggunakan tanggal dan pencarian di atas, termasuk semua halaman.</p>
        </form>
        <SaleTable sales={sales} />
        <Pagination page={salesPage} total={salesTotal}
          onPage={(page) => void runLoadAction(() => loadSales(page, appliedSalesFilter), "Halaman penjualan dimuat.")} />
      </section>
    </div>
  );
}
