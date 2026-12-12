import { money } from "../../shared/money";
import { ProductCostEditor } from "./ProductCostEditor";
import type { Product } from "./types";

function markupDescription(product: Product): string {
  if (product.costPrice === null) return "Harga beli belum diketahui";
  const cost = Number(product.costPrice);
  if (cost === 0) return "Markup tidak dapat dihitung";
  const percentage = (Number(product.price) - cost) / cost * 100;
  return `Markup ${percentage.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;
}

export function ProductRow({ product, busy, onSaveCost, onTogglePublished }: {
  product: Product;
  busy: boolean;
  onSaveCost: (product: Product, cost: string) => Promise<void>;
  onTogglePublished: (product: Product) => Promise<void>;
}) {
  return (
    <tr>
      <td data-label="Produk">
        <strong>{product.name}</strong>
        <small>{product.sku}</small>
      </td>
      <td data-label="Harga beli">
        <ProductCostEditor product={product} busy={busy} onSave={onSaveCost} />
      </td>
      <td data-label="Harga jual / markup">
        {money(product.price)}
        <small>{markupDescription(product)}</small>
      </td>
      <td data-label="Stok">
        <span className={product.stock <= 5 ? "stock-low" : ""}>{product.stock}</span>
      </td>
      <td data-label="Publikasi">
        <label className="publication-toggle">
          <input
            type="checkbox"
            role="switch"
            checked={product.isPublished}
            disabled={busy}
            aria-label={`Publikasi ${product.name}`}
            onChange={() => void onTogglePublished(product)}
          />
          <span className="publication-toggle-track" aria-hidden="true" />
          <span>{product.isPublished ? "Aktif" : "Nonaktif"}</span>
        </label>
        {product.isPublished && product.stock <= 0 && <small>Stok habis; tidak tersedia di katalog publik.</small>}
      </td>
    </tr>
  );
}
