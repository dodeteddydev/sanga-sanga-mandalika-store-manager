export type CashTransactionInput = {
  type: "OWNER_WITHDRAWAL" | "OWNER_LOAN";
  amount: number;
  description: string;
  borrowerId: string | null;
  occurredAt: unknown;
};

export type RepaymentInput = {
  amount: number;
  note: string;
  paidAt: Date;
};
