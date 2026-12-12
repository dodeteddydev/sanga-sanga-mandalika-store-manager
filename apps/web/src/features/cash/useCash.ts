import { useState } from "react";
import { request, errorMessage } from "../../shared/api";
import type { CashSummary } from "./types";

export function useCash() {
  const [cash, setCash] = useState<CashSummary | null>(null);

  async function loadCash(page: number) {
    const response = await request(`/api/cash/summary?page=${page}`);
    if (!response.ok) throw new Error(await errorMessage(response));
    setCash(await response.json());
  }

  return { cash, loadCash };
}
