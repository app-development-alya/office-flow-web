export interface MonthWiseProposal {
  month: string; // e.g., "2025-06"
  totalProposals: number;
  convertedProposals: string;
}

export interface ProposalInsights {
  monthWise: MonthWiseProposal[];
}

export interface ProposalInsightsResponse {
  data: ProposalInsights;
}
