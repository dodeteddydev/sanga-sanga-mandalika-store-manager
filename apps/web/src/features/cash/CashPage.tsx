import { useState } from "react";
import type { FormEvent } from "react";
import { request, errorMessage } from "../../shared/api";
import { money } from "../../shared/money";
import { Pagination } from "../../shared/Pagination";
import { useToast } from "../../shared/toast";
import type { CashSummary, CashTransaction, CashRepayment } from "./types";
import { CashBalance } from "./CashBalance";

export function CashPage({ cash, busy, onPage, onSaved, onError }: {
  cash: CashSummary;
  busy: boolean;
  onPage: (page: number) => void;
  onSaved: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [balanceRevision, setBalanceRevision] = useState(0);
  const [repaying, setRepaying] = useState<string | null>(null);
  async function submitTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const type = String(form.get("type"));
    setSaving(true);
    try {
      const response = await request("/api/cash/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          amount: form.get("amount"),
          description: form.get("description"),
          borrowerId: type === "OWNER_LOAN" && form.get("borrowerId")
            ? String(form.get("borrowerId"))
            : null,
          occurredAt: form.get("occurredAt"),
        }),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      formElement.reset();
      setBalanceRevision((current) => current + 1);
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Pencatatan uang tidak dapat disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function repay(event: FormEvent<HTMLFormElement>, transaction: CashTransaction) {
    event.preventDefault();
    const amount = new FormData(event.currentTarget).get("amount");
    setSaving(true);
    try {
      const response = await request(`/api/cash/transactions/${transaction.id}/repayments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, note: "Pelunasan pinjaman" }),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      setRepaying(null);
      setBalanceRevision((current) => current + 1);
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Pelunasan tidak dapat disimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <CashBalance busy={busy} revision={balanceRevision} onSaved={onSaved} onError={onError} />
      <section className="stats cash-stats">
        <article><span>Pengambilan pemilik</span><strong>{money(cash.totals.withdrawal)}</strong></article>
        <article><span>Total pinjaman</span><strong>{money(cash.totals.loan)}</strong></article>
        <article><span>Sudah dikembalikan</span><strong>{money(cash.totals.repaid)}</strong></article>
        <article><span>Masih dipinjam</span><strong>{money(cash.totals.outstanding)}</strong></article>
      </section>
      <div className="grid-two">
        <section className="card">
          <h2>Catat uang keluar</h2>
          <form onSubmit={submitTransaction}>
            <label htmlFor="cash-type">Jenis pencatatan</label>
            <select id="cash-type" name="type">
              <option value="OWNER_WITHDRAWAL">Pengambilan uang pemilik</option>
              <option value="OWNER_LOAN">Peminjaman uang usaha</option>
            </select>
            <label htmlFor="cash-borrower">Peminjam (untuk pinjaman)</label>
            <select id="cash-borrower" name="borrowerId">
              <option value="">Pilih peminjam</option>
              {cash.users.map((user) => <option key={user.id} value={user.id}>{user.name} ({user.username})</option>)}
            </select>
            <label htmlFor="cash-amount">Jumlah (Rp)</label><input id="cash-amount" name="amount" type="number" min="1" step="0.01" required />
            <label htmlFor="cash-date">Tanggal</label><input id="cash-date" name="occurredAt" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
            <label htmlFor="cash-description">Keterangan (opsional)</label><textarea id="cash-description" name="description" rows={3} />
            <button type="submit" disabled={busy || saving}>{saving ? "Menyimpan..." : "Simpan pencatatan"}</button>
          </form>
        </section>
        <section className="card table-card">
          <h2>Riwayat uang keluar</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Tanggal</th><th>Jenis</th><th>Pihak</th><th>Jumlah</th><th>Status</th></tr></thead>
              <tbody>{cash.transactions.length === 0 && <tr className="empty-row"><td colSpan={5}>Belum ada pencatatan uang keluar.</td></tr>}
                {cash.transactions.map((transaction) => {
                const paid = Number(transaction.paidAmount);
                const remaining = Math.max(0, Number(transaction.amount) - paid);
                return (
                  <tr key={transaction.id}>
                    <td data-label="Tanggal">{new Date(transaction.occurredAt).toLocaleDateString("id-ID")}</td>
                    <td data-label="Jenis">{transaction.type === "OWNER_LOAN" ? "Pinjaman" : "Pengambilan"}</td>
                    <td data-label="Pihak">{transaction.borrower?.name ?? transaction.createdBy.name}</td>
                    <td data-label="Jumlah">{money(transaction.amount)}</td>
                    <td data-label="Status">
                      {transaction.type === "OWNER_LOAN" ? (
                        <>
                          {remaining === 0
                            ? <span className="badge paid">Lunas</span>
                            : <><span className="badge unpaid">Sisa {money(remaining)}</span>
                              {repaying !== transaction.id && <button className="link-button repay-button" type="button" disabled={busy || saving} onClick={() => setRepaying(transaction.id)}>Catat pelunasan</button>}
                              {repaying === transaction.id && <form className="repayment-form" onSubmit={(event) => void repay(event, transaction)}>
                                <label htmlFor={`repayment-${transaction.id}`}>Jumlah pelunasan (Rp)</label>
                                <input id={`repayment-${transaction.id}`} name="amount" type="number" min="0.01" max={remaining} step="0.01" required />
                                <button type="submit" disabled={saving}>{saving ? "Menyimpan..." : "Simpan pelunasan"}</button>
                                <button type="button" className="secondary" disabled={saving} onClick={() => setRepaying(null)}>Batal</button>
                              </form>}
                            </>}
                          <RepaymentHistory key={`${transaction.id}-${transaction.paidAmount}`} transactionId={transaction.id} />
                        </>
                      ) : <span className="badge">Dicatat</span>}
                    </td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
          <Pagination page={cash.page} total={cash.total} onPage={onPage} />
        </section>
      </div>
    </>
  );
}

function RepaymentHistory({ transactionId }: { transactionId: string }) {
  const notify = useToast();
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<{ repayments: CashRepayment[]; page: number; total: number } | null>(null);
  const [error, setError] = useState("");

  async function load(page: number) {
    setError("");
    try {
      const response = await request(`/api/cash/transactions/${transactionId}/repayments?page=${page}`);
      if (!response.ok) throw new Error(await errorMessage(response));
      setHistory(await response.json());
      notify("success", "Riwayat pelunasan dimuat.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Riwayat pelunasan tidak dapat dimuat.";
      setError(message);
      notify("error", message);
    }
  }

  return (
    <div>
      <button type="button" className="link-button" aria-expanded={open} onClick={() => {
        setOpen(!open);
        if (!open) void load(1);
      }}>{open ? "Tutup riwayat" : "Riwayat pelunasan"}</button>
      {open && error && <p className="error">{error}</p>}
      {open && history && <>
        {history.repayments.length === 0 && <p>Belum ada pelunasan.</p>}
        <ul>{history.repayments.map((repayment) => <li key={repayment.id}>
          {new Date(repayment.paidAt).toLocaleDateString("id-ID")} — {money(repayment.amount)} ({repayment.createdBy.name}){repayment.note && `: ${repayment.note}`}
        </li>)}</ul>
        <Pagination page={history.page} total={history.total} onPage={(page) => void load(page)} />
      </>}
    </div>
  );
}
