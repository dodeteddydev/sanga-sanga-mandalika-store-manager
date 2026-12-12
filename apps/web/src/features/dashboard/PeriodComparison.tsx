import { useEffect, useState } from "react";
import { request, errorMessage } from "../../shared/api";
import { money } from "../../shared/money";
import { useToast } from "../../shared/toast";
import type { DateRange, PeriodSummary } from "./types";

function dateInputValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function monthRange(offset: number): DateRange {
  const now = new Date();
  return {
    start: dateInputValue(new Date(now.getFullYear(), now.getMonth() + offset, 1)),
    end: dateInputValue(new Date(now.getFullYear(), now.getMonth() + offset + 1, 0)),
  };
}

export function PeriodComparison() {
  const notify = useToast();
  const [first, setFirst] = useState<DateRange>(() => monthRange(0));
  const [second, setSecond] = useState<DateRange>(() => monthRange(-1));
  const [result, setResult] = useState<{ first: PeriodSummary; second: PeriodSummary; ranges: [DateRange, DateRange] } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function compare(firstRange: DateRange, secondRange: DateRange, userInitiated = false) {
    setBusy(true);
    setError("");
    try {
      const responses = await Promise.all([firstRange, secondRange].map((range) =>
        request(`/api/dashboard/period?${new URLSearchParams(range)}`)));
      const failed = responses.find((response) => !response.ok);
      if (failed) throw new Error(await errorMessage(failed));
      const [firstResult, secondResult] = await Promise.all(responses.map((response) => response.json()));
      setResult({ first: firstResult, second: secondResult, ranges: [firstRange, secondRange] });
      if (userInitiated) notify("success", "Perbandingan penjualan diperbarui.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Laporan tidak dapat dimuat.";
      setError(message);
      notify("error", message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { void compare(monthRange(0), monthRange(-1)); }, []);

  return (
    <section className="card period-card">
      <h2>Perbandingan penjualan</h2>
      <p>Bandingkan dua rentang tanggal, termasuk bulan yang berbeda.</p>
      <form onSubmit={(event) => { event.preventDefault(); void compare(first, second, true); }}>
        <div className="period-ranges">
          {[{ label: "Periode 1", range: first, setRange: setFirst }, { label: "Periode 2", range: second, setRange: setSecond }].map(({ label, range, setRange }, index) => (
            <fieldset key={label}>
              <legend>{label}</legend>
              <label htmlFor={`period-start-${index}`}>Dari tanggal</label>
              <input id={`period-start-${index}`} type="date" required value={range.start}
                onChange={(event) => setRange({ ...range, start: event.target.value })} />
              <label htmlFor={`period-end-${index}`}>Sampai tanggal</label>
              <input id={`period-end-${index}`} type="date" required value={range.end}
                onChange={(event) => setRange({ ...range, end: event.target.value })} />
            </fieldset>
          ))}
        </div>
        <button type="submit" disabled={busy}>{busy ? "Memuat..." : "Bandingkan"}</button>
      </form>
      {error && <p className="error">{error}</p>}
      {result && (
        <div className="period-results">
          {[result.first, result.second].map((summary, index) => {
            const range = result.ranges[index];
            if (!range) return null;
            return (
              <article key={index}>
                <h3>Periode {index + 1}</h3>
                <p>{range.start} s.d. {range.end}</p>
                <p>Penjualan: <strong>{money(summary.revenue)}</strong> ({summary.saleCount} transaksi)</p>
                <p>Laba kotor yang diketahui: <strong>{summary.grossProfit === null ? "Belum tersedia" : money(summary.grossProfit)}</strong></p>
                <p>Penjualan dengan harga beli diketahui: {summary.knownCount} dari {summary.saleCount} ({money(summary.knownRevenue)})</p>
                {summary.knownCount < summary.saleCount && <p className="error">Laba periode belum lengkap karena ada harga beli yang tidak diketahui.</p>}
              </article>
            );
          })}
        </div>
      )}
      <p>Penjualan termasuk yang belum dibayar. Laba kotor = total penjualan setelah diskon dikurangi harga beli barang; belum termasuk biaya operasional, pengambilan, atau pinjaman.</p>
    </section>
  );
}
