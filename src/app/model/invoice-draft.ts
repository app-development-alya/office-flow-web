export interface InvoiceDraft {
  subject: string | null;
  terms: string | null;
  isUSD: boolean | null;
  trnNumber: string | null;
  items: { item: string; quantity: number; rate: number; vat: number }[];
  warnings: string[];
  proposalFound: boolean;
}
