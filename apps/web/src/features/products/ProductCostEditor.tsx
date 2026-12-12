import { useEffect, useState } from "react";
import type { Product } from "./types";

export function ProductCostEditor({ product, busy, onSave }: {
  product: Product;
  busy: boolean;
  onSave: (product: Product, cost: string) => Promise<void>;
}) {
  const [cost, setCost] = useState(product.costPrice === null ? "" : String(product.costPrice));
  useEffect(() => {
    setCost(product.costPrice === null ? "" : String(product.costPrice));
  }, [product.costPrice]);
  return (
    <form onSubmit={(event) => { event.preventDefault(); void onSave(product, cost); }}>
      <label htmlFor={`cost-${product.id}`}>Harga beli {product.name}</label>
      <input id={`cost-${product.id}`} type="number" min="0" step="0.01" required value={cost}
        onChange={(event) => setCost(event.target.value)} />
      <button type="submit" disabled={busy}>Simpan harga beli</button>
    </form>
  );
}
