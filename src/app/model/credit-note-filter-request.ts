export interface CreditNoteFilterRequest {
  categories?: string[];
  employees?: string[];
  fromDate?: string | null;
  toDate?: string | null;
  companies?: string[];
}
