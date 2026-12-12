import { useState } from "react";
import { request, errorMessage } from "../../shared/api";
import type { Dashboard } from "./types";
import type { Sale } from "../sales/types";

export function useDashboard() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [recentSales, setRecentSales] = useState<Sale[]>([]);

  async function loadDashboard() {
    const [dashboardRes, salesRes] = await Promise.all([request("/api/dashboard"), request("/api/sales")]);
    const failed = [dashboardRes, salesRes].find((response) => !response.ok);
    if (failed) throw new Error(await errorMessage(failed));
    setDashboard(await dashboardRes.json());
    const recent = (await salesRes.json()).sales;
    setRecentSales(recent.slice(0, 8));
  }

  return { dashboard, recentSales, loadDashboard };
}
