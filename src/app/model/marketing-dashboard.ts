export interface MarketingDashboard {
  numberOfProposalsThisWeek?: number;
  numberOfProposalsThisMonth?: number;

  // INTERNAL Status — Weekly breakdown
  numberOfProposalsInternalInReviewThisWeek?: number;
  numberOfProposalsInternalApprovedThisWeek?: number;
  numberOfProposalsInternalChangesRequestedThisWeek?: number;
  numberOfProposalsInternalCancelledThisWeek?: number;

  // INTERNAL Status — Monthly breakdown
  numberOfProposalsInternalInReviewThisMonth?: number;
  numberOfProposalsInternalApprovedThisMonth?: number;
  numberOfProposalsInternalChangesRequestedThisMonth?: number;
  numberOfProposalsInternalCancelledThisMonth?: number;

  // CLIENT Status — Overall (no weekly/monthly)
  numberOfProposalsClientWaiting?: number;
  numberOfProposalsClientApproved?: number;
  numberOfProposalsClientOnHold?: number;
  numberOfProposalsClientCancelled?: number;
}
