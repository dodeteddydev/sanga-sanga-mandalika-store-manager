import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ToastProvider } from "./shared/toast";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/components.css";
import "./styles/responsive.css";

const root = document.getElementById("root");
if (!root) throw new Error("Elemen aplikasi tidak ditemukan.");
createRoot(root).render(<StrictMode><ToastProvider><App /></ToastProvider></StrictMode>);
