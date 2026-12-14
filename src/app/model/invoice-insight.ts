import { Company } from "./company";
import { Employee } from "./employe";

export interface MonthWiseInvoice {
  month: string; // e.g., "2025-06"
  totalInvoices: number;
  paidAmount: string; // e.g., "0.00"
  unpaidAmount: string; // e.g., "1200.00"
  partiallyPaidAmount: string; // e.g., "0.00"
}

export interface EmployeeWiseInvoice {
  employee: Employee;
  totalInvoices: number;
  totalInvoiceAmount: string; // e.g., "10283.35"
  totalPaidAmount: string; // e.g., "166.80"
  totalCreditNoteAmount: string; // e.g., "9915.75"
  unpaidAmount: string; // e.g., "166.80"
  partiallyPaidAmount: string; // e.g., "9915.75"
}

export interface TopCompanyInvoice {
  company: Company;
  totalInvoiceAmount: string; // e.g., "10283.35"
  totalPaidAmount: string; // e.g., "166.80"
  totalCreditNoteAmount: string; // e.g., "9915.75"
}

export interface InvoiceInsights {
  monthWise: MonthWiseInvoice[];
  employeeWise: EmployeeWiseInvoice[];
  topCompanies: TopCompanyInvoice[];
}

export interface InvoiceInsightsResponse {
  data: InvoiceInsights;
}
