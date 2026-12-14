export interface LeadAnalyticsKpi {
  totalLeads: number;
  newLeads: number;
  convertedLeads: number;
  conversionRate: number;
  proposalsSent: number;
  totalRevenue: number;
}

export interface LeadBySource {
  source: string;
  count: number;
}

export interface RevenueByCategory {
  category: string;
  revenue: number | string;
  proposalCount: number;
}

export interface RevenueByLead {
  leadId: string;
  leadName: string;
  source: string | null;
  proposalCount: number;
  revenue: number | string;
}

export interface MonthlyTrendEntry {
  month: string; // "YYYY-MM"
  newLeads: number;
  converted: number;
  proposals: number;
  revenue: number | string;
}

export interface ProposalStatusEntry {
  status: "Approved" | "Pending" | "Rejected" | "Unknown";
  count: number;
}

export interface LeadAnalyticsResponse {
  period: {
    label: string;
    fromDate: string;
    toDate: string;
  };
  kpi: LeadAnalyticsKpi;
  leadsBySource: LeadBySource[];
  revenueByCategory: RevenueByCategory[];
  revenueByLead: RevenueByLead[];
  monthlyTrend: MonthlyTrendEntry[];
  proposalStatusBreakdown: ProposalStatusEntry[];
  agingProposals?: AgingProposals;
}

export interface AgingProposalEntry {
  proposalId: number;
  proposalNumber: string;
  proposalType: string;
  clientName: string;
  daysSinceSent: number;
  lastSentAt: string | null;
  lastSentTo: string | null;
  sendCount: number;
  agingFrom: string;
  companyId?: string;
  leadId?: string;
  preparedByFirstName?: string;
  preparedByLastName?: string;
}

export interface AgingBucket {
  label: string;
  count: number;
  proposals: AgingProposalEntry[];
}

export interface AgingProposals {
  summary: {
    total: number;
    fresh: number;
    followUp: number;
    overdue: number;
    critical: number;
    stale: number;
  };
  buckets: {
    fresh: AgingBucket;
    followUp: AgingBucket;
    overdue: AgingBucket;
    critical: AgingBucket;
    stale: AgingBucket;
  };
}
