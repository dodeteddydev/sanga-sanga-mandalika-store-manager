export type CashUser = { id: string; name: string; username: string };
export type CashRepayment = { id: string; amount: number | string; note: string; paidAt: string; createdBy: CashUser };
export type CashTransaction = {
  id: string;
  type: "OWNER_WITHDRAWAL" | "OWNER_LOAN";
  amount: number | string;
  description: string;
  occurredAt: string;
  borrower?: CashUser | null;
  createdBy: CashUser;
  paidAmount: string;
};
export type CashSummary = {
  users: CashUser[];
  totals: { withdrawal: string; loan: string; outstanding: string; repaid: string };
  transactions: CashTransaction[];
  page: number;
  total: number;
  pageSize: number;
};
