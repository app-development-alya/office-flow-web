import { Company } from "./company";
import { Pagination } from "./company-service";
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
  pagination?: Pagination;
}
