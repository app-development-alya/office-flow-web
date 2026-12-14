import { Company } from "./company";
import { CompanyService, Pagination } from "./company-service";
import { Employee } from "./employe";
import { Service, Status } from "./service";

export interface TierTimeTracking {
  allocatedMinutes: number;
  loggedMinutes: number;
}

export interface ServiceTimeTracking {
  partner: TierTimeTracking;
  manager: TierTimeTracking;
  staff: TierTimeTracking;
}

export interface ServiceRemarkSummary {
  latest: {
    remark: string;
    createdAt: string;
    employeeName: string;
    timeSpendManager?: string;
    timeSpendPartner?: string;
    timeSpendStaff?: string;
    timeAllocatedManager?: string;
    timeAllocatedPartner?: string;
    timeAllocatedStaff?: string;
    statusId?: string;
  } | null;
  count: number;
}

export interface ServiceDashboardRow {
  id: number;
  endDate: string;
  service: CompanyService;
  employee: Employee | null;
  company: Company | null;
  status: Status | null;
  timeTracking: ServiceTimeTracking;
  remarks: ServiceRemarkSummary;
  serviceNumber?: string;
  reviewer?: Employee | null;
  fromDate?: string | null;
  toDate?: string | null;
}

export interface CategoryCount {
  category: { id: string | null; name: string };
  totalServices: number;
}

export interface EmployeeCategorySummary {
  employee: { id: string | null; firstName: string; lastName: string };
  totalServices: number;
  categories: CategoryCount[];
}

export interface ServiceCount {
  service: { id: string; name: string };
  totalServices: number;
}

export interface EmployeeBreakdownSummary {
  employee: { id: string | null; firstName: string; lastName: string };
  totalServices: number;
  categories: CategoryCount[];
  services: ServiceCount[];
}

export interface ServiceDashboardResponse {
  data: ServiceDashboardRow[];
  pagination: {
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
  };
  summary: {
    byEmployee: EmployeeBreakdownSummary[];
    byCategory: CategoryCount[];
    byService: ServiceCount[];
  };
}

export interface ServiceDashboardFilter {
  employees?: (string | number | null)[];
  categories?: (string | number)[];
  services?: (string | number)[]; // new
  statuses?: string[];
  regions?: (string | number)[];
  startDate?: string;
  endDate?: string;
  companies?: string[];
  overdueOnly?: boolean;
  hasReviewer?: boolean;
  statusNames?: string[];
  serviceNumber?: string;
}

export const REMARK_TYPES = [
  "pending_from_our_side",
  "pending_from_client",
  "other",
] as const;

export type RemarkType = (typeof REMARK_TYPES)[number];

export const REMARK_TYPE_LABELS: Record<RemarkType, string> = {
  pending_from_our_side: "Pending from our side",
  pending_from_client: "Pending from client",
  other: "Other",
};

export interface RemarkAttachment {
  id: number;
  name: string;
  url: string;
  mimeType: string;
  size: number;
}

export interface ServiceRemark {
  id: number;
  remark: string;
  remarkType: RemarkType;
  remarkTypeLabel: string;
  createdAt: string;
  firstName: string;
  lastName: string;
  attachments: RemarkAttachment[];
  employeeName?: string;
  timeSpendManager?: string;
  timeSpendPartner?: string;
  timeSpendStaff?: string;
  timeAllocatedManager?: string;
  timeAllocatedPartner?: string;
  timeAllocatedStaff?: string;
  statusId?: string;
}

export interface RemarksListFilter {
  remarkTypes?: RemarkType[];
  page?: number;
  pageSize?: number;
}

export interface RemarkListItem {
  id: number;
  remark: string;
  remarkType: RemarkType;
  remarkTypeLabel: string;
  createdAt: string;
  employeeName: string;
  companyServiceId: number;
  serviceNumber: string;
  companyName: string;
  serviceName: string;
  attachmentCount: number;
  assignedEmployeeName?: string;
}

export interface RemarksListResponse {
  data: RemarkListItem[];
  pagination: {
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
  };
}

export interface RemarksOverview {
  total: number;
  byType: Record<RemarkType, number>;
}
