import type { useAuth } from "./useAuth";
import { appName } from "../../shared/brand";

export function LoginPage({ auth, error, busy }: {
  auth: ReturnType<typeof useAuth>;
  error: string;
  busy: boolean;
}) {
  const { username, password, setUsername, setPassword, login } = auth;
  return (
    <main className="shell login-shell">
      <header className="brand">
        <img className="brand-mark" src="/sanga-sanga-mandalika.webp" alt={`Logo ${appName}`} />
        <div><strong>{appName}</strong><span>Sistem Manajemen Usaha</span></div>
      </header>
      <section className="card login-card">
        <p className="eyebrow">AKSES PENGELOLA</p>
        <h1>Selamat datang</h1>
        <p>Silakan masuk untuk mengelola usaha Anda.</p>
        {error && <p className="error">{error}</p>}
        <form onSubmit={login}>
          <label htmlFor="username">Nama pengguna</label>
          <input id="username" autoComplete="username" required value={username}
            onChange={(event) => setUsername(event.target.value)} />
          <label htmlFor="password">Kata sandi</label>
          <input id="password" type="password" autoComplete="current-password" required
            value={password} onChange={(event) => setPassword(event.target.value)} />
          <button type="submit" disabled={busy}>{busy ? "Memproses..." : "Masuk ke aplikasi"}</button>
        </form>
      </section>
    </main>
  );
}
