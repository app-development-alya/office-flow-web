export interface ServiceFilterRequest {
  regions?: number[];
  categories?: string[];
  employees?: string[];
  startDate?: string | null;
  endDate?: string | null;
  companies?: string[];
  statuses?: string[];
  isEndingThisWeek?: boolean;
  isEndingThisMonth?: boolean;
  isEndingThisWeekWithStatus?: string;
  isEndingThisMonthWithStatus?: string;
  fromDate?: string | null;
  toDate?: string | null;
  serviceNumber?: string | null;
  showCancelled?: boolean;
  showAssigned?: boolean;
  excludeParticipants?: boolean;
}
