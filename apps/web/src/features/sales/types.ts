import type { Customer } from "../customers/types";
import type { Product } from "../products/types";

export type Sale = {
  id: string;
  invoiceNumber: string;
  status: "PAID" | "PARTIAL" | "UNPAID";
  total: number | string;
  paidAmount: number | string;
  customer?: Customer | null;
  items: { quantity: number; unitPrice: number | string; product: Product }[];
};
