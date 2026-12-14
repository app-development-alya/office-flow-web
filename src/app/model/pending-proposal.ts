import { Pagination, setTo1pmLocalTime } from "./company-service";
import { Consultancy } from "./consultancy";
import { KYC } from "./kyc";
import { Region } from "./region";

export interface PendingProposal {
  id?: string;
  name: string;
  lastProposalDate?: string;
  lastPeriod?: string;
  lastProposalNumber?: string;
}

export interface PendingProposalResponse {
  data?: PendingProposal[];
  pagination?: Pagination;
}
