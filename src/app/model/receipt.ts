import { Employee } from "./employe";

export interface Receipt {
  id?: string;
  date?: Date | null;
  paymentMethod?: string;
  chequeNumber?: string;
  chequeDate?: Date | null;
  bank?: string;
  being?: string;
  employee?: Employee;
  file?: File;
  invoiceId?: string | number;
  number?: string | number;
  type?: string;
  invoiceAmount?: number | string;
  invoices?: InvoiceAmount[];
  dated?: Date | null;
  receiptUrl?: string;
}

export interface InvoiceAmount {
  invoiceNumber?: string;
  invoiceId?: number | string;
  amount?: number | string;
  invoiceAmount?: number | string;
}
