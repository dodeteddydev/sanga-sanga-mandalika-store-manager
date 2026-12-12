import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { request, errorMessage } from "../../shared/api";
import { useToast } from "../../shared/toast";
import type { User } from "./types";

export function useAuth({ setBusy, setError, showError }: {
  setBusy: (busy: boolean) => void;
  setError: (message: string) => void;
  showError: (error: unknown) => void;
}) {
  const notify = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  async function checkSession() {
    setLoading(true);
    setError("");
    try {
      const response = await request("/api/auth/me");
      if (response.status === 401) {
        setUser(null);
      } else if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        throw new Error(await errorMessage(response));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sesi tidak dapat diperiksa.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void checkSession(); }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await request("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      const data = await response.json();
      setUser(data.user);
      setPassword("");
      notify("success", "Berhasil masuk.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tidak dapat masuk.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      const response = await request("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error(await errorMessage(response));
      setUser(null);
      setUsername("");
      notify("success", "Berhasil keluar.");
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  }

  return { user, loading, username, password, setUsername, setPassword, login, logout };
}
