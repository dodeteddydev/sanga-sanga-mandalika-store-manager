import { useState } from "react";
import { request, errorMessage } from "../../shared/api";
import type { FormEvent } from "react";
import type { FeatureActions } from "../../shared/feature-actions";
import type { Customer } from "./types";

export function useCustomers({ setBusy, setError, refreshAfterSave }: FeatureActions) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerPage, setCustomerPage] = useState(1);
  const [customerTotal, setCustomerTotal] = useState(0);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerApplied, setCustomerApplied] = useState("");

  async function loadCustomers(page: number, search: string) {
    const response = await request(`/api/customers?${new URLSearchParams({ page: String(page), search })}`);
    if (!response.ok) throw new Error(await errorMessage(response));
    const data = await response.json();
    setCustomers(data.customers);
    setCustomerPage(data.page);
    setCustomerTotal(data.total);
    setCustomerApplied(search);
  }

  async function addCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await request("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          phone: form.get("phone"),
          address: form.get("address"),
          type: form.get("type"),
          notes: form.get("notes"),
        }),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      formElement.reset();
      await refreshAfterSave("Pembeli berhasil disimpan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pembeli tidak dapat disimpan.");
    } finally {
      setBusy(false);
    }
  }

  return {
    customers, customerPage, customerTotal, customerSearch, setCustomerSearch,
    customerApplied, loadCustomers, addCustomer,
  };
}
