export interface TallyLedger {
  name: string;
  parentGroup: string | null;
  closingBalance: number | null;
  syncedAt: string;
}

export interface TallySettings {
  companyName: string | null;
  vatLedger: string | null;
  cashLedger: string | null;
  stripeLedger: string | null;
  lastLedgerSync: string | null;
  lastVoucherSync: string | null;
  defaultSalesLedger: string | null;
}

export interface TallyStatus {
  server: boolean;
  company: boolean;
  ledgerCount: number;
  ms: number;
  message: string;
}

export interface ClientMatch {
  id: number;
  name: string;
  ledgerName: string | null;
  ledgerGroup: string | null;
  status: "MATCHED" | "NOT_IN_TALLY";
}

export interface ClientMatchResponse {
  summary: {
    total: number;
    matched: number;
    notInTally: number;
    ledgerCount: number;
  };
  data: ClientMatch[];
}

export interface TallyVoucher {
  guid: string;
  voucherType: string;
  voucherNumber: string;
  voucherDate: string;
  partyLedger: string | null;
  amount: number | null;
  cancelled: number;
}

export interface TallyVoucherResponse {
  data: TallyVoucher[];
  types: { voucherType: string; count: number }[];
}

export interface ReconcileRow {
  status: "MATCHED" | "MISMATCH" | "MISSING" | "ONLY_IN_TALLY";
  invoiceId: number | null;
  invoiceNumber: string;
  invoiceDate: string | null;
  party: string | null;
  total: number | null;
  tallyDate: string | null;
  tallyParty: string | null;
  tallyAmount: number | null;
  notes: string[];
  edited?: boolean;
  pushed?: boolean;
  postedAt?: string | null;
}

export interface ReconcileResponse {
  summary: {
    portalInvoices: number;
    matched: number;
    mismatch: number;
    missing: number;
    onlyInTally: number;
    edited: number;
  };
  cache: {
    voucherCount: number;
    from: string | null;
    to: string | null;
    syncAgeMin?: number | null;
    freshMin?: number;
  };
  voucherTypes: string[];
  data: ReconcileRow[];
}

export type ReconEntity = "INVOICE" | "CREDIT_NOTE" | "RECEIPT";

export interface PushResponse {
  message?: string;
  voucher: {
    company: string;
    type: string;
    number: string;
    date: string;
    party: string;
    lines: { ledger: string; side: "Dr" | "Cr"; amount: number }[];
  };
  warnings: string[];
}

export interface ItemMapping {
  itemName: string;
  uses: number;
  ledgerName: string | null;
}

export interface UpdateResponse {
  message?: string;
  voucher: PushResponse["voucher"];
  current: {
    number: string;
    date: string;
    party: string | null;
    amount: number | null;
  };
  oldDate: string;
  newDate: string;
  warnings: string[];
}

export interface TallyDepositLedger {
  name: string;
  parentGroup: string;
}

export interface DepositLedgersResponse {
  ledgers: TallyDepositLedger[];
  defaultCashLedger: string | null;
}
