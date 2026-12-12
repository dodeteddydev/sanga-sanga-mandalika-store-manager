import { useState } from "react";
import { request, errorMessage } from "../../shared/api";
import type { FormEvent } from "react";
import type { FeatureActions } from "../../shared/feature-actions";
import type { Product } from "./types";

export function useProducts({ setBusy, setError, refreshAfterSave }: FeatureActions) {
  const [products, setProducts] = useState<Product[]>([]);
  const [productPage, setProductPage] = useState(1);
  const [productTotal, setProductTotal] = useState(0);
  const [productSearch, setProductSearch] = useState("");
  const [productApplied, setProductApplied] = useState("");

  async function loadProducts(page: number, search: string) {
    const response = await request(`/api/products?${new URLSearchParams({ page: String(page), search })}`);
    if (!response.ok) throw new Error(await errorMessage(response));
    const data = await response.json();
    setProducts(data.products);
    setProductPage(data.page);
    setProductTotal(data.total);
    setProductApplied(search);
  }

  async function addProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await request("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          sku: form.get("sku"),
          description: form.get("description"),
          price: form.get("price"),
          costPrice: form.get("costPrice"),
          stock: form.get("stock"),
          isPublished: form.get("isPublished") === "on",
        }),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      formElement.reset();
      await refreshAfterSave("Produk berhasil disimpan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Produk tidak dapat disimpan.");
    } finally {
      setBusy(false);
    }
  }

  async function togglePublished(product: Product) {
    setBusy(true);
    setError("");
    try {
      const response = await request(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !product.isPublished }),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      await refreshAfterSave(product.isPublished ? "Publikasi produk dinonaktifkan." : "Publikasi produk diaktifkan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Produk tidak dapat diperbarui.");
    } finally {
      setBusy(false);
    }
  }

  async function updateCost(product: Product, costPrice: string) {
    setBusy(true);
    setError("");
    try {
      const response = await request(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ costPrice }),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      await refreshAfterSave("Harga beli berhasil diperbarui.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Harga beli tidak dapat diperbarui.");
    } finally {
      setBusy(false);
    }
  }

  return {
    products, productPage, productTotal, productSearch, setProductSearch, productApplied,
    loadProducts, addProduct, togglePublished, updateCost,
  };
}
