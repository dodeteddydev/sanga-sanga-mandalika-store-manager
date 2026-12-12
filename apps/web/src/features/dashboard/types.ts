export type Dashboard = {
  customerCount: number;
  productCount: number;
  lowStock: number;
  salesTodayCount: number;
  salesTodayTotal: number;
  receivableTotal: number;
};
export type PeriodSummary = {
  saleCount: number;
  knownCount: number;
  revenue: string;
  knownRevenue: string;
  grossProfit: string | null;
};
export type DateRange = { start: string; end: string };
