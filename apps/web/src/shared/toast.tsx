import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

type Toast = { id: number; type: "success" | "error"; message: string };
type Notify = (type: Toast["type"], message: string) => void;

const ToastContext = createContext<Notify | null>(null);

export function useToast(): Notify {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error("ToastProvider tidak tersedia.");
  return notify;
}

function ToastItem({ toast, dismiss }: { toast: Toast; dismiss: (id: number) => void }) {
  useEffect(() => {
    if (toast.type !== "success") return;
    const timer = window.setTimeout(() => dismiss(toast.id), 8000);
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.type, dismiss]);

  return (
    <div className={`toast toast-${toast.type}`}>
      <span role={toast.type === "error" ? "alert" : "status"}>{toast.message}</span>
      <button type="button" className="toast-close" aria-label="Tutup notifikasi" onClick={() => dismiss(toast.id)}>×</button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const notify = useCallback<Notify>((type, message) => {
    const toast = { id: ++nextId.current, type, message };
    setToasts((current) => current.some((item) => item.type === type && item.message === message)
      ? current : [...current, toast]);
  }, []);
  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast-container" aria-label="Notifikasi">
        {toasts.map((toast) => <ToastItem key={toast.id} toast={toast} dismiss={dismiss} />)}
      </div>
    </ToastContext.Provider>
  );
}
