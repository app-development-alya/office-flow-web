import { Company } from "./company";
import { Lead } from "./lead";

export interface Proposal {
  id?: string | number;
  proposalDate?: Date | null;
  companyId?: string;
  leadId?: string;
  objective?: string;
  objective1?: string;
  objective2?: string;
  objective3?: string;
  scope?: string;
  deliverables?: string;
  period?: string;
  proposalNumber?: string | number;
  items?: ProposalItem[];
  file?: File | null;
  emirate?: string;
  completionTime?: string;
  isVatIncluded?: boolean;
  isUSD?: boolean;
  numberOfCopies?: number;
  paymentTerms?: string;
  liquidPaymentTerms?: string[];
  hasProposalSend?: boolean;
  status?: boolean | number | string;
  remarks?: string;
  isUploaded?: boolean;

  employeeId?: string;
  planningTimeline?: string;
  planningDueDate?: Date | null;
  fieldworkTimeline?: string;
  fieldworkDueDate?: Date | null;
  draftTimeline?: string;
  draftDueDate?: Date | null;
  finalTimeline?: string;
  finalDueDate?: Date | null;
  version?: string;
  clientStatus?: boolean | number | string;
  lead?: Lead;
  company?: Company;
  signedProposalStatus?: boolean | number | string;
  proposalType?: string;
  workDetails?: ProposalWorkDetails[];
  isMonthly?: boolean;
  otherItems?: ProposalItem[];
  preparedByFirstName?: string;
  preparedByLastName?: string;
  notes?: string;
  subject?: string;
  clientRemarks?: string;
}

export interface ProposalItem {
  id?: string;
  proposalId?: number | string;
  amount?: number | string;
  item?: string;
  quantity?: number | string;
  rate?: number | string;
}

export interface ProposalWorkDetails {
  id?: string;
  proposalId?: number | string;
  work?: string;
  noOfTransactions?: number | string;
}
