export type MatchConfidence = "high" | "medium" | "low" | "none" | "manual";

export interface StatementAllocation {
  invoiceId: number;
  invoiceNumber: string;
  companyId: number;
  companyName: string;
  outstanding: number;
  amount: number;
}

export interface OpenInvoice {
  invoiceId: number;
  invoiceNumber: string;
  invoiceDate: string | null;
  companyId: number;
  companyName: string;
  total: number;
  outstanding: number;
}

// As returned by POST /receipts/statement/parse
export interface StatementRow {
  txnId: number;
  status: number; // 0 pending, 1 receipted, 2 ignored
  receiptId: number | null;
  txnDate: string; // YYYY-MM-DD
  description: string;
  reference: string | null;
  amount: number;
  confidence: MatchConfidence;
  reason: string;
  companyName: string | null;
  allocations: StatementAllocation[];
  likelyStripe: boolean;
  suggestedType: string;
  verified: boolean; // false = AI-read row that could not be cross-checked
  note: string | null;
  possibleDuplicate: boolean;
}

// Client-side review state
export interface StatementReviewRow extends StatementRow {
  include: boolean;
  ignored: boolean;
  paymentMethod: string;
}

export interface StatementCommitResult {
  txnId: number;
  success: boolean;
  receiptId?: number;
  number?: number | string;
  being?: string;
  message?: string;
}

// As returned by GET /receipts/statement/missing-files
export interface MissingFileReceipt {
  txnId: number;
  receiptId: number;
  number: number | string;
  dated: string; // YYYY-MM-DD
  type: number; // 1 Cash, 2 Cheque, 3 Online Transfer
  bank: string | null;
  being: string | null;
  chequeNumber: string | null;
  chequeDate: string | null;
  employeeId: number | string | null;
  amount: number | string;
  companyName: string | null;
}
