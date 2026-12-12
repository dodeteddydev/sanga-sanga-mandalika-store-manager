import { useEffect, useState } from "react";
import { useToast } from "./shared/toast";
import { appName } from "./shared/brand";
import { NavigationIcon } from "./app/NavigationIcon";
import type { Tab } from "./app/NavigationIcon";
import { LoginPage } from "./features/auth/LoginPage";
import { useAuth } from "./features/auth/useAuth";
import { CashPage } from "./features/cash/CashPage";
import { useCash } from "./features/cash/useCash";
import { CustomersPage } from "./features/customers/CustomersPage";
import { useCustomers } from "./features/customers/useCustomers";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { useDashboard } from "./features/dashboard/useDashboard";
import { ProductsPage } from "./features/products/ProductsPage";
import { useProducts } from "./features/products/useProducts";
import { SalesPage } from "./features/sales/SalesPage";
import { useSales } from "./features/sales/useSales";

export default function App() {
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setErrorState] = useState("");
  const [tab, setTab] = useState<Tab>("beranda");
  const auth = useAuth({ setBusy, setError, showError });
  const { user, loading, logout } = auth;

  const actions = { setBusy, setError, refreshAfterSave };
  const customersFeature = useCustomers(actions);
  const productsFeature = useProducts(actions);
  const salesFeature = useSales();
  const cashFeature = useCash();
  const dashboardFeature = useDashboard();

  function setError(message: string) {
    setErrorState(message);
    if (message) notify("error", message);
  }

  function showError(err: unknown) {
    setError(err instanceof Error ? err.message : "Data tidak dapat dimuat.");
  }

  async function runLoadAction(load: () => Promise<void>, message: string) {
    setError("");
    try {
      await load();
      notify("success", message);
    } catch (err) {
      showError(err);
    }
  }

  async function loadData() {
    if (tab === "beranda") {
      await dashboardFeature.loadDashboard();
    } else if (tab === "pembeli") {
      await customersFeature.loadCustomers(customersFeature.customerPage, customersFeature.customerApplied);
    } else if (tab === "produk") {
      await productsFeature.loadProducts(productsFeature.productPage, productsFeature.productApplied);
    } else if (tab === "penjualan") {
      await salesFeature.loadSales(salesFeature.salesPage, salesFeature.appliedSalesFilter);
    } else {
      await cashFeature.loadCash(cashFeature.cash?.page ?? 1);
    }
  }

  async function refreshAfterSave(message: string) {
    notify("success", message);
    try {
      await loadData();
    } catch (err) {
      setError(`Data tersimpan, tetapi tampilan gagal diperbarui: ${err instanceof Error ? err.message : "coba buka kembali menu ini."}`);
    }
  }

  useEffect(() => {
    if (user) {
      setError("");
      void loadData().catch(showError);
    }
  }, [user, tab]);

  if (loading) {
    return <main className="shell login-shell"><section className="card">Memeriksa sesi...</section></main>;
  }

  if (!user) return <LoginPage auth={auth} error={error} busy={busy} />;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <header className="brand compact">
          <img className="brand-mark" src="/sanga-sanga-mandalika.webp" alt={`Logo ${appName}`} />
          <div><strong>{appName}</strong><span>Sistem Manajemen Usaha</span></div>
        </header>
        <nav aria-label="Menu utama">
          {(["beranda", "penjualan", "pembeli", "produk", "keuangan"] as Tab[]).map((item) => (
            <button key={item} type="button" className={tab === item ? "nav-active" : ""}
              aria-current={tab === item ? "page" : undefined}
              onClick={() => setTab(item)}>
              <NavigationIcon tab={item} />
              <span>{item.charAt(0).toUpperCase() + item.slice(1)}</span>
            </button>
          ))}
        </nav>
        <button className="secondary logout" type="button" disabled={busy} onClick={() => void logout()}>
          Keluar
        </button>
      </aside>
      <div className="content">
        <div className="mobile-brand">
          <img src="/sanga-sanga-mandalika.webp" alt="" />
          <strong>{appName}</strong>
        </div>
        <header className="topbar">
          <div><p className="eyebrow">PENGELOLAAN USAHA</p><h1>{tab.charAt(0).toUpperCase() + tab.slice(1)}</h1></div>
          <span className="user-greeting">Halo, <strong>{user.name}</strong></span>
          <button className="mobile-logout" type="button" disabled={busy} onClick={() => void logout()} aria-label="Keluar">
            Keluar
          </button>
        </header>
        {error && <p className="error">{error}</p>}

        {tab === "beranda" && dashboardFeature.dashboard && <DashboardPage dashboard={dashboardFeature.dashboard} recentSales={dashboardFeature.recentSales} />}

        {tab === "pembeli" && <CustomersPage feature={customersFeature} busy={busy} runLoadAction={runLoadAction} />}

        {tab === "produk" && <ProductsPage feature={productsFeature} busy={busy} runLoadAction={runLoadAction} />}

        {tab === "penjualan" && <SalesPage feature={salesFeature} busy={busy} runLoadAction={runLoadAction} setError={setError} refreshAfterSave={refreshAfterSave} />}

        {tab === "keuangan" && cashFeature.cash && (
          <CashPage
            cash={cashFeature.cash}
            busy={busy}
            onPage={(page) => void runLoadAction(() => cashFeature.loadCash(page), "Halaman keuangan dimuat.")}
            onSaved={async () => { setError(""); await refreshAfterSave("Pencatatan keuangan berhasil disimpan."); }}
            onError={setError}
          />
        )}
      </div>
    </main>
  );
}
