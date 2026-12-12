import { useState } from "react";
import { request, errorMessage } from "../../shared/api";
import type { Sale } from "./types";

export function useSales() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [salesPage, setSalesPage] = useState(1);
  const [salesTotal, setSalesTotal] = useState(0);
  const [salesFilter, setSalesFilter] = useState({ search: "", start: "", end: "" });
  const [appliedSalesFilter, setAppliedSalesFilter] = useState({ search: "", start: "", end: "" });

  async function loadSales(page: number, filter: typeof salesFilter) {
    const params = new URLSearchParams({ page: String(page), ...filter });
    const response = await request(`/api/sales?${params}`);
    if (!response.ok) throw new Error(await errorMessage(response));
    const data = await response.json();
    setSales(data.sales);
    setSalesPage(data.page);
    setSalesTotal(data.total);
    setAppliedSalesFilter(filter);
  }

  return { sales, salesPage, salesTotal, salesFilter, setSalesFilter, appliedSalesFilter, loadSales };
}
