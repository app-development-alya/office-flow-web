import { Status } from "./service";

export interface InvoiceFilterRequest {
  categories?: string[];
  employees?: string[];
  fromDate?: string | null;
  toDate?: string | null;
  companies?: string[];
  leads?: string[];
  paid?: number | null;
  isWithCreditNotes?: boolean | null;
  regions?: number[];
  invoiceNumber?: string | null;
  serviceStatuses?: string[];
  services?: string[];
}
