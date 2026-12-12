export type SalesQuery = {
  page: number;
  search: string;
  from: Date | null;
  to: Date | null;
};

export type SaleInput = {
  customerId: string | null;
  items: { productId: string; quantity: number }[];
  discount: number;
  paidAmount: number;
  paymentMethod: "CASH" | "TRANSFER";
  notes: string;
};
