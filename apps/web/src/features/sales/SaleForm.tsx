import { useState } from "react";
import type { FormEvent } from "react";
import { request, errorMessage } from "../../shared/api";
import { money } from "../../shared/money";
import { DirectoryPicker } from "../../shared/DirectoryPicker";
import type { Customer } from "../customers/types";
import type { Product } from "../products/types";

export function SaleForm({ busy, onSaved, onError }: {
  busy: boolean;
  onSaved: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [items, setItems] = useState<{ product: Product | null; quantity: number }[]>([
    { product: null, quantity: 1 },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [discount, setDiscount] = useState("0");
  const canEstimate = items.every((item) => item.product && Number.isInteger(item.quantity) && item.quantity > 0)
    && discount !== "" && Number.isFinite(Number(discount)) && Number(discount) >= 0;
  const subtotal = items.reduce((sum, item) => sum + Number(item.product?.price ?? 0) * item.quantity, 0);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSubmitting(true);
    try {
      const response = await request("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: customer?.id ?? null,
          items: items.filter((item) => item.product !== null).map((item) => ({
            productId: item.product?.id,
            quantity: item.quantity,
          })),
          discount: form.get("discount"),
          paidAmount: form.get("paidAmount"),
          paymentMethod: form.get("paymentMethod"),
          notes: form.get("notes"),
        }),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      formElement.reset();
      setCustomer(null);
      setItems([{ product: null, quantity: 1 }]);
      setDiscount("0");
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Penjualan tidak dapat disimpan.");
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <section className="card">
      <h2>Catat penjualan</h2>
      <form onSubmit={submit}>
        <DirectoryPicker<Customer>
          kind="customers"
          label="Pembeli"
          value={customer}
          onChange={setCustomer}
          describe={(item) => `${item.name} - ${item.phone}`}
        />
        {items.map((item, index) => (
          <div className="sale-item" key={index}>
            <DirectoryPicker<Product>
              kind="products"
              label={`Produk ${index + 1}`}
              value={item.product}
              onChange={(product) => setItems((current) => current.map((entry, entryIndex) =>
                entryIndex === index ? { ...entry, product } : entry))}
              describe={(product) => `${product.name} (${product.sku}, stok ${product.stock})`}
            />
            <label>
              Jumlah produk {index + 1}
              <input
                type="number"
                min="1"
                step="1"
                required
                value={item.quantity}
                onChange={(event) => setItems((current) => current.map((entry, entryIndex) =>
                  entryIndex === index ? { ...entry, quantity: Number(event.target.value) } : entry))}
              />
            </label>
            {items.length > 1 && (
              <button
                type="button"
                className="remove-item"
                onClick={() => setItems((current) => current.filter((_, entryIndex) => entryIndex !== index))}
              >
                Hapus produk {index + 1}
              </button>
            )}
          </div>
        ))}
        <button type="button" className="secondary add-item" onClick={() => setItems((current) => [...current, { product: null, quantity: 1 }])}>
          <span aria-hidden="true">+</span> Tambah produk
        </button>
        <label htmlFor="sale-discount">Diskon (Rp)</label>
        <input id="sale-discount" name="discount" type="number" min="0" step="0.01" value={discount} onChange={(event) => setDiscount(event.target.value)} />
        {canEstimate && <p className="sale-total">Perkiraan total: <strong>{money(Math.max(0, subtotal - Number(discount)))}</strong></p>}
        <label htmlFor="sale-paid">Jumlah dibayar (Rp)</label>
        <input id="sale-paid" name="paidAmount" type="number" min="0" step="0.01" defaultValue="0" aria-describedby="sale-paid-help" />
        <p id="sale-paid-help" className="field-help">Isi 0 jika pembeli belum membayar. Sisa pembayaran akan dicatat sebagai piutang.</p>
        <label htmlFor="sale-payment">Metode pembayaran</label>
        <select id="sale-payment" name="paymentMethod"><option value="CASH">Tunai</option><option value="TRANSFER">Transfer</option></select>
        <label htmlFor="sale-notes">Catatan (opsional)</label>
        <textarea id="sale-notes" name="notes" rows={2} />
        <button type="submit" disabled={busy || submitting || items.some((item) => !item.product)}>Simpan penjualan</button>
      </form>
    </section>
  );
}
