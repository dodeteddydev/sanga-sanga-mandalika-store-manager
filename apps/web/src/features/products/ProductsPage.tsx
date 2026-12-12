import { Pagination } from "../../shared/Pagination";
import type { RunLoadAction } from "../../shared/feature-actions";
import { ProductRow } from "./ProductRow";
import type { useProducts } from "./useProducts";

export function ProductsPage({ feature, busy, runLoadAction }: {
  feature: ReturnType<typeof useProducts>;
  busy: boolean;
  runLoadAction: RunLoadAction;
}) {
  const { products, productPage, productTotal, productSearch, setProductSearch, productApplied, loadProducts, addProduct, togglePublished, updateCost } = feature;
  return (
    <div className="grid-two">
      <section className="card">
        <h2>Tambah produk</h2>
        <form onSubmit={addProduct}>
          <label htmlFor="product-name">Nama produk</label>
          <input id="product-name" name="name" required maxLength={120} />
          <label htmlFor="product-sku">Kode produk / SKU</label>
          <input id="product-sku" name="sku" required maxLength={60} />
          <label htmlFor="product-cost">Harga beli per barang (Rp)</label>
          <input id="product-cost" name="costPrice" type="number" min="0" step="0.01" required />
          <label htmlFor="product-price">Harga jual per barang (Rp)</label>
          <input id="product-price" name="price" type="number" min="0" step="0.01" required />
          <label htmlFor="product-stock">Stok awal</label>
          <input id="product-stock" name="stock" type="number" min="0" step="1" required />
          <label htmlFor="product-description">Deskripsi (opsional)</label>
          <textarea id="product-description" name="description" rows={3} />
          <label className="check">
            <input name="isPublished" type="checkbox" /> Aktifkan publikasi produk
          </label>
          <p className="field-help">Produk yang aktif dan tersedia dalam stok dapat diakses melalui API katalog publik.</p>
          <button type="submit" disabled={busy}>Simpan produk</button>
        </form>
      </section>
      <section className="card table-card">
        <h2>Stok produk</h2>
        <p>Aktifkan publikasi agar produk dengan stok tersedia masuk ke API katalog publik. Website publik perlu terhubung ke API ini.</p>
        <form onSubmit={(event) => {
          event.preventDefault();
          void runLoadAction(() => loadProducts(1, productSearch), "Pencarian produk selesai.");
        }}>
          <label htmlFor="product-search">Cari nama atau SKU</label>
          <input id="product-search" maxLength={100} value={productSearch} onChange={(event) => setProductSearch(event.target.value)} />
          <button type="submit">Cari produk</button>
        </form>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Produk</th><th>Harga beli</th><th>Harga jual / markup</th><th>Stok</th><th>Publik</th></tr>
            </thead>
            <tbody>
              {products.length === 0 && <tr className="empty-row"><td colSpan={5}>Belum ada produk yang ditampilkan.</td></tr>}
              {products.map((product) => (
                <ProductRow
                  key={product.id}
                  product={product}
                  busy={busy}
                  onSaveCost={updateCost}
                  onTogglePublished={togglePublished}
                />
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={productPage} total={productTotal} onPage={(page) => void runLoadAction(() => loadProducts(page, productApplied), "Halaman produk dimuat.")} />
      </section>
    </div>
  );
}
