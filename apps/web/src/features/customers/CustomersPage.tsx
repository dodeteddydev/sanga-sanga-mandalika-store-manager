import { Pagination } from "../../shared/Pagination";
import type { RunLoadAction } from "../../shared/feature-actions";
import type { useCustomers } from "./useCustomers";

export function CustomersPage({ feature, busy, runLoadAction }: {
  feature: ReturnType<typeof useCustomers>;
  busy: boolean;
  runLoadAction: RunLoadAction;
}) {
  const { customers, customerPage, customerTotal, customerSearch, setCustomerSearch, customerApplied, loadCustomers, addCustomer } = feature;
  return (
    <div className="grid-two">
      <section className="card">
        <h2>Tambah pembeli</h2>
        <form onSubmit={addCustomer}>
          <label htmlFor="customer-name">Nama pembeli</label><input id="customer-name" name="name" required maxLength={100} />
          <label htmlFor="customer-phone">Nomor WhatsApp / telepon</label><input id="customer-phone" name="phone" type="tel" required placeholder="Contoh: 08123456789" />
          <label htmlFor="customer-type">Jenis pembeli</label>
          <select id="customer-type" name="type"><option value="REGULAR">Pembeli reguler</option><option value="RESELLER">Reseller</option></select>
          <label htmlFor="customer-address">Alamat (opsional)</label><textarea id="customer-address" name="address" rows={3} />
          <label htmlFor="customer-notes">Catatan (opsional)</label><textarea id="customer-notes" name="notes" rows={2} />
          <button type="submit" disabled={busy}>Simpan pembeli</button>
        </form>
      </section>
      <section className="card table-card">
        <h2>Daftar pembeli</h2>
        <form onSubmit={(event) => {
          event.preventDefault();
          void runLoadAction(() => loadCustomers(1, customerSearch), "Pencarian pembeli selesai.");
        }}>
          <label htmlFor="customer-search">Cari nama atau nomor telepon</label>
          <input id="customer-search" maxLength={100} value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)} />
          <button type="submit">Cari pembeli</button>
        </form>
        <div className="table-wrap">
          <table><thead><tr><th>Nama</th><th>Kontak</th><th>Jenis</th></tr></thead>
            <tbody>{customers.length === 0 && <tr className="empty-row"><td colSpan={3}>Belum ada pembeli yang ditampilkan.</td></tr>}
              {customers.map((customer) => (
              <tr key={customer.id}><td data-label="Nama">{customer.name}</td><td data-label="Kontak">{customer.phone}</td>
                <td data-label="Jenis"><span className={`badge ${customer.type.toLowerCase()}`}>{customer.type === "RESELLER" ? "Reseller" : "Reguler"}</span></td></tr>
            ))}</tbody>
          </table>
        </div>
        <Pagination page={customerPage} total={customerTotal} onPage={(page) => void runLoadAction(() => loadCustomers(page, customerApplied), "Halaman pembeli dimuat.")} />
      </section>
    </div>
  );
}
