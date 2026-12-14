import { Company } from "./company";
import { Pagination } from "./company-service";
import { Consultancy } from "./consultancy";
import { Employee } from "./employe";
import { Service } from "./service";

export interface Invoice {
  id?: number | string;
  contractAmount?: number | string;
  vat?: number | string;
  total?: number | string;
  details?: InvoiceDetail[];
  company?: Company;
  employee?: Employee;
  paid?: number;
  service?: Service;
  companyServiceId?: string;
  startDate?: string | null;
  endDate?: string | null;
}

export interface InvoiceDetail {
  id?: number | string;
  invoiceId?: number | string;
  invoiceDate?: Date | null;
  dueDate?: Date | null;
  invoiceNumber?: string;
  serviceNumber?: string;
  gross?: number | string;
  vat?: number | string;
  total?: number | string;
  file?: File | undefined;
  fileName?: string;
  collectionDate?: string;
  items?: InvoiceItem[];
  company?: Company;
  employee?: Employee;
  paid?: number;
  service?: Service;
  transactionNumber?: string;
  terms?: string;
  subject?: string;
  isUSD?: number;
  companyServiceId?: string;
  preparedBy?: string;
  preparedByID?: string;
  paidAmount?: number | string;
  isForConsultancy?: number;
  consultancyId?: string;
  consultancy?: Consultancy;
  latestSendDate?: string;
  notificationCount?: string | number;
  creditNoteTotal?: number | string;
  serviceStatusName?: string;
  receiptsCount?: number | string;
  creditNotesCount?: number | string;
}

export interface InvoiceItem {
  id?: number | string;
  invoiceDetailId?: number;
  item?: string;
  rate?: number | string;
  quantity?: number | string;
  vat?: number | string;
  total?: number | string;
  grossAmount?: number | string;
}

export interface InvoiceResponse {
  data?: Invoice[];
  totalInvoiceAmount?: number;
  totalPaidAmount?: number;
  pagination?: Pagination;
}

export interface InvoiceDetailResponse {
  data?: InvoiceDetail[];
  totalInvoiceAmount?: number;
  totalPaidAmount?: number;
  totalCreditNoteAmount?: number;
  pagination?: Pagination;
}

// invoice-items.constant.ts
export const INVOICE_ITEM_OPTIONS: string[] = [
  // Core fees
  "Professional fees",
  "Consultancy fees",
  "Consultation Fees",
  "Service fees",
  "Application Fees",
  "Registration Fees",
  "Government Charges",
  "Courier Charges",
  "Discount",
  "Reimbursement",
  "50% Advance Fees",
  "Commission",
  "Booster Commission",

  // Accounting & audit
  "Accounting Charges",
  "Bookkeeping Charges",
  "Updation of Books of Accounts",
  "Audit Fees",
  "Audit Report",
  "Accounting & Audit Fees",
  "Sales Audit Fees",
  "Liquidation Fees",
  "Liquidation Report",
  "Subscription Charges for QuickBooks",
  "Local File & Master File",

  // Tax
  "VAT Return Filing Fees",
  "Corporate Tax Return Filing Fees",
  "Corporate Tax Registration",
  "Corporate Tax Deregistration",
  "GOAML Registration Fees",

  // Licensing & company setup
  "License Renewal Fees",
  "License Amendment Fees",
  "Company License Cancellation Charges",
  "Establishment Card Renewal",
  "Business Setup Assistance Fees",
  "Share Capital Amendment Fees",
  "MOA Drafting & Approval Process",
  "Company Stamp Charges",
  "Company Registry Extract",
  "Certified Copy",
  "Trademark Search Fees",
  "Ejari Fees",
  "NOC Fees",
  "Newspaper Advertisement Fees",

  // Visa & immigration
  "Visa Application Fees",
  "Employment Visa Application Fees",
  "Visa Renewal Fees",
  "Visa Cancellation Fees",
  "Medical & Emirates ID Application",
  "Immigration Card Renewal Fees",
  "Re-entry Permit Fees",
  "Insurance Premium",

  // Documents
  "Attestation Fees",
  "Appointment Letter Fees",
  "Notary Public Fees",
  "Dubai Customs Clearance Letter Fees",
  "Police Clearance Letter",
];
