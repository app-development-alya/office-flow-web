export interface InvoiceAnalyticsPeriod {
  label: string;
  fromDate: string;
  toDate: string;
}

export interface InvoiceAnalyticsKpi {
  totalInvoices: number;
  newInvoices: number;
  totalInvoicedAmount: number;
  totalPaidAmount: number;
  totalCreditNoteAmount: number;
  outstandingAmount: number;
  collectionRate: number;
}

export interface InvoicesByServiceItem {
  category: string;
  invoiceCount: number;
  revenue: number;
}

export interface RevenueByCompanyItem {
  companyId: string;
  companyName: string;
  invoiceCount: number;
  revenue: number;
}

export interface InvoiceMonthlyTrendItem {
  month: string;
  invoiceCount: number;
  invoiced: number;
  collected: number;
}

export interface PaymentStatusBreakdownItem {
  status: "Unpaid" | "Paid" | "Partial" | "Unknown";
  count: number;
}

export interface AgingInvoiceEntry {
  invoiceId: string;
  invoiceNumber: string;
  clientName: string;
  companyId?: string;
  companyServiceId?: string;
  daysSinceInvoice: number;
  invoiceDate: string;
  total: number;
  paidAmount: number;
  outstanding: number;
  creditNoteAmount?: number;
  employeeFirstName?: string;
  employeeLastName?: string;
  lastNotifiedAt?: string | null;
}

export type AgingInvoiceBucketKey =
  | "fresh"
  | "followUp"
  | "overdue"
  | "critical"
  | "stale";

export interface AgingInvoiceBucket {
  label: string;
  count: number;
  totalOutstanding: number;
  invoices: AgingInvoiceEntry[];
}

export interface AgingInvoices {
  summary: Record<AgingInvoiceBucketKey, number> & { total: number };
  buckets: Record<AgingInvoiceBucketKey, AgingInvoiceBucket>;
}

export interface CompanyOutstandingItem {
  companyId: string;
  companyName: string;
  invoiceCount: number;
  totalOutstanding: number;
  invoices: AgingInvoiceEntry[];
}

export interface InvoiceAnalyticsResponse {
  period: InvoiceAnalyticsPeriod;
  kpi: InvoiceAnalyticsKpi;
  invoicesByService: InvoicesByServiceItem[];
  revenueByCompany: RevenueByCompanyItem[];
  monthlyTrend: InvoiceMonthlyTrendItem[];
  paymentStatusBreakdown: PaymentStatusBreakdownItem[];
  filteredByEmployees: string[] | null;
  agingInvoices: AgingInvoices;
  companyOutstanding: CompanyOutstandingItem[];
}
