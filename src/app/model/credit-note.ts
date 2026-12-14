import { Pagination } from "./company-service";
import { InvoiceDetail } from "./invoice";
import { Service } from "./service";

export interface CreditNote {
  id?: number | string;
  creditNoteNumber?: string;
  invoiceId?: number | string;
  creditNoteDate?: Date | null;
  gross?: number | string;
  vat?: number | string;
  total?: number | string;
  reason?: string;
  isUSD?: number;
  companyServiceId?: string;
  trnNumber?: string;
  preparedByID?: string;
  items?: CreditNoteDetail[];
  file?: File | undefined;
  invoice?: InvoiceDetail;
}

export interface CreditNoteDetail {
  id?: number | string;
  invoiceDetailId?: number;
  item?: string;
  rate?: number | string;
  quantity?: number | string;
  vat?: number | string;
  total?: number | string;
  grossAmount?: number | string;
}

export interface CreditNotelResponse {
  data?: CreditNote[];
  totalCreditNoteAmount?: number;
  pagination?: Pagination;
}
