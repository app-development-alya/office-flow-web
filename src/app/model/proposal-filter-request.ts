export interface ProposalFilterRequest {
  proposalNumber?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  companies?: string[];
  statuses?: number[];
  clientStatuses?: number[];
  leads?: string[];
  types?: string[];
  showLeadOnly?: boolean;
  showSentProposalOnly?: boolean;
}
