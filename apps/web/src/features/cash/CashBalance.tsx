import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { request, errorMessage } from "../../shared/api";
import { DirectoryPicker } from "../../shared/DirectoryPicker";
import { money } from "../../shared/money";
import { Pagination } from "../../shared/Pagination";
import { useToast } from "../../shared/toast";
import type { Product } from "../products/types";

type Balance = {
  opening: { amount: string; startsOn: string } | null;
  balance: string | null;
  totals?: { sales: string; repayments: string; ownerOut: string; expenses: string; purchases: string };
};
type Expense = { id: string; amount: string; description: string; occurredOn: string; createdBy: { name: string } };
type Purchase = {
  id: string; quantity: number; unitCost: string; total: string; description: string; occurredOn: string;
  product: { name: string; sku: string }; createdBy: { name: string };
};
type Page<T, K extends string> = { page: number; total: number } & Record<K, T[]>;

function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function displayDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

async function load<T>(path: string): Promise<T> {
  const response = await request(path);
  if (!response.ok) throw new Error(await errorMessage(response));
  return response.json();
}

export function CashBalance({ busy, revision, onSaved, onError }: {
  busy: boolean;
  revision: number;
  onSaved: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const notify = useToast();
  const [balance, setBalance] = useState<Balance | null>(null);
  const [expenses, setExpenses] = useState<Page<Expense, "expenses"> | null>(null);
  const [purchases, setPurchases] = useState<Page<Purchase, "purchases"> | null>(null);
  const [expensePage, setExpensePage] = useState(1);
  const [purchasePage, setPurchasePage] = useState(1);
  const [reload, setReload] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingOpening, setEditingOpening] = useState(false);
  const [saving, setSaving] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [unitCost, setUnitCost] = useState("");

  useEffect(() => {
    let active = true;
    setLoadError("");
    setLoading(true);
    Promise.all([
      load<Balance>("/api/cash/balance"),
      load<Page<Expense, "expenses">>(`/api/cash/expenses?page=${expensePage}`),
      load<Page<Purchase, "purchases">>(`/api/cash/purchases?page=${purchasePage}`),
    ]).then(([nextBalance, nextExpenses, nextPurchases]) => {
      if (!active) return;
      setBalance(nextBalance);
      setExpenses(nextExpenses);
      setPurchases(nextPurchases);
      setLoading(false);
    }).catch((error: unknown) => {
      if (!active) return;
      const message = error instanceof Error ? error.message : "Data saldo tidak dapat dimuat.";
      setLoadError(message);
      setLoading(false);
      notify("error", message);
    });
    return () => { active = false; };
  }, [revision, expensePage, purchasePage, reload, notify]);

  async function save(path: string, method: "POST" | "PUT", data: object) {
    const response = await request(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error(await errorMessage(response));
  }

  async function submitOpening(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await save("/api/cash/opening", "PUT", { amount: form.get("amount"), startsAt: form.get("startsAt") });
      setEditingOpening(false);
      setReload((current) => current + 1);
      await onSaved();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Saldo awal tidak dapat disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function submitExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    setSaving(true);
    try {
      await save("/api/cash/expenses", "POST", {
        amount: form.get("amount"), occurredAt: form.get("occurredAt"), description: form.get("description"),
      });
      element.reset();
      setExpensePage(1);
      setReload((current) => current + 1);
      await onSaved();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Biaya operasional tidak dapat disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function submitPurchase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product) return;
    const element = event.currentTarget;
    const form = new FormData(element);
    setSaving(true);
    try {
      await save("/api/cash/purchases", "POST", {
        productId: product.id, quantity: form.get("quantity"), unitCost,
        occurredAt: form.get("occurredAt"), description: form.get("description"),
      });
      element.reset();
      setProduct(null);
      setUnitCost("");
      setPurchasePage(1);
      setReload((current) => current + 1);
      await onSaved();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Pembelian barang tidak dapat disimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {loadError && <section className="card">
        <p className="error">{loadError}</p>
        <button type="button" className="secondary" onClick={() => setReload((current) => current + 1)}>Coba lagi</button>
      </section>}
      {loading && <p role="status">Memperbarui saldo dan riwayat...</p>}
      {balance && !loadError && <>
        <section className="card balance-card">
          <h2>Saldo usaha</h2>
          {balance.opening && balance.balance !== null && balance.totals ? <>
            <p className="balance-amount"><strong className={Number(balance.balance) < 0 ? "negative-balance" : ""}>{money(balance.balance)}</strong></p>
            <p>Saldo awal {money(balance.opening.amount)} sebelum transaksi tanggal {displayDate(balance.opening.startsOn)}.</p>
            <div className="balance-breakdown">
              <span>Pembayaran penjualan <strong>+ {money(balance.totals.sales)}</strong></span>
              <span>Pengembalian pinjaman <strong>+ {money(balance.totals.repayments)}</strong></span>
              <span>Pengambilan dan pinjaman pemilik <strong>− {money(balance.totals.ownerOut)}</strong></span>
              <span>Pembelian barang <strong>− {money(balance.totals.purchases)}</strong></span>
              <span>Biaya operasional <strong>− {money(balance.totals.expenses)}</strong></span>
            </div>
            <p className="field-help">Tunai dan transfer digabung. Piutang belum dibayar tidak menambah saldo; pelunasan piutang setelah penjualan belum dapat dicatat. Transaksi setelah hari ini belum dihitung.</p>
            {!editingOpening && <button type="button" className="secondary" onClick={() => setEditingOpening(true)}>Ubah saldo awal</button>}
          </> : <p>Isi saldo awal agar uang usaha dapat dihitung.</p>}
          {(!balance.opening || editingOpening) && <form onSubmit={submitOpening} className="opening-form">
            <h3>{balance.opening ? "Ubah saldo awal" : "Atur saldo awal"}</h3>
            <p className="field-help">Masukkan uang yang tersedia sebelum transaksi pada tanggal tersebut. Transaksi pada tanggal itu dan setelahnya akan dihitung kembali.</p>
            <label htmlFor="opening-amount">Saldo awal (Rp)</label>
            <input id="opening-amount" name="amount" type="number" min="0" max="9999999999999.99" step="0.01" defaultValue={balance.opening?.amount ?? "0"} required />
            <label htmlFor="opening-date">Tanggal mulai</label>
            <input id="opening-date" name="startsAt" type="date" max={today()} defaultValue={balance.opening?.startsOn ?? today()} required />
            {balance.opening && <label className="check"><input type="checkbox" required /> Saya memahami perubahan ini menghitung ulang saldo.</label>}
            <button type="submit" disabled={busy || saving}>{saving ? "Menyimpan..." : "Simpan saldo awal"}</button>
            {balance.opening && <button type="button" className="secondary" disabled={saving} onClick={() => setEditingOpening(false)}>Batal</button>}
          </form>}
        </section>

        <div className="grid-two balance-forms">
          <section className="card">
            <h2>Catat pembelian barang</h2>
            <p className="field-help">Pembelian langsung mengurangi saldo dan menambah stok. Jangan catat ulang pembelian yang sudah termasuk dalam stok. Harga beli mengikuti pembelian dengan tanggal terbaru.</p>
            <form onSubmit={submitPurchase}>
              <DirectoryPicker<Product>
                kind="products" label="Produk" value={product}
                onChange={(value) => { setProduct(value); setUnitCost(value?.costPrice == null ? "" : String(value.costPrice)); }}
                describe={(item) => `${item.name} (${item.sku}, stok ${item.stock})`}
              />
              <label htmlFor="purchase-quantity">Jumlah barang</label>
              <input id="purchase-quantity" name="quantity" type="number" min="1" max="2147483647" step="1" required />
              <label htmlFor="purchase-cost">Harga beli per barang (Rp)</label>
              <input id="purchase-cost" type="number" min="0" max="9999999999999.99" step="0.01" value={unitCost} onChange={(event) => setUnitCost(event.target.value)} required />
              <label htmlFor="purchase-date">Tanggal pembelian</label>
              <input id="purchase-date" name="occurredAt" type="date" max={today()} defaultValue={today()} required />
              <label htmlFor="purchase-note">Keterangan (opsional)</label>
              <textarea id="purchase-note" name="description" rows={2} maxLength={1000} />
              <button type="submit" disabled={busy || saving || !product}>{saving ? "Menyimpan..." : "Simpan pembelian"}</button>
            </form>
            {purchases && <div className="balance-history">
              <h3>Riwayat pembelian</h3>
              {purchases.purchases.length === 0 ? <p>Belum ada pembelian barang.</p> : <ul>
                {purchases.purchases.map((item) => <li key={item.id}>
                  <strong>{item.product.name}</strong> ({item.product.sku})<br />
                  {displayDate(item.occurredOn)} · {item.quantity} × {money(item.unitCost)} = {money(item.total)}
                  <small>Dicatat {item.createdBy.name}{item.description && ` — ${item.description}`}</small>
                </li>)}
              </ul>}
              <Pagination page={purchases.page} total={purchases.total} onPage={setPurchasePage} />
            </div>}
          </section>

          <section className="card">
            <h2>Catat biaya operasional</h2>
            <p className="field-help">Contohnya ongkos kirim, listrik, atau biaya usaha lainnya. Jangan masukkan pembelian barang di sini.</p>
            <form onSubmit={submitExpense}>
              <label htmlFor="expense-amount">Jumlah biaya (Rp)</label>
              <input id="expense-amount" name="amount" type="number" min="0.01" max="9999999999999.99" step="0.01" required />
              <label htmlFor="expense-date">Tanggal biaya</label>
              <input id="expense-date" name="occurredAt" type="date" max={today()} defaultValue={today()} required />
              <label htmlFor="expense-note">Keterangan</label>
              <textarea id="expense-note" name="description" rows={2} maxLength={1000} />
              <button type="submit" disabled={busy || saving}>{saving ? "Menyimpan..." : "Simpan biaya"}</button>
            </form>
            {expenses && <div className="balance-history">
              <h3>Riwayat biaya</h3>
              {expenses.expenses.length === 0 ? <p>Belum ada biaya operasional.</p> : <ul>
                {expenses.expenses.map((item) => <li key={item.id}>
                  <strong>{money(item.amount)}</strong> · {displayDate(item.occurredOn)}
                  <small>Dicatat {item.createdBy.name}{item.description && ` — ${item.description}`}</small>
                </li>)}
              </ul>}
              <Pagination page={expenses.page} total={expenses.total} onPage={setExpensePage} />
            </div>}
          </section>
        </div>
      </>}
    </>
  );
}
