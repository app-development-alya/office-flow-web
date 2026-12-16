import { Pagination } from "./company-service";

export interface Leave {
  id?: number;
  employeeId?: string;
  employeeFirstName?: string;
  leaveTypeId?: number;
  reason?: string;
  timeSpend?: string;
  numberOfDays?: number;
  leaveTypeName?: string;
  status?: string | number;
  firstName?: string;
  lastName?: string;
  startDate?: string;
  endDate?: string;
  hasDocument?: number;
  /** From the leave type: weekend days inside the leave count as leave days */
  countsWeekends?: boolean | number;
}

export interface LeaveRequest {
  id?: number;
  startDate?: string;
  endDate?: string;
  leaveTypeId?: number | string;
  numberOfDays?: number | string;
  reason?: string;
  employeeId?: string;
  file?: File;
}

export interface LeaveResponse {
  data?: Leave[];
  pagination?: Pagination;
}

export interface LeaveSummary {
  leaveTypeId?: number | string;
  leaveTypeName?: string;
  totalLeavesTaken?: number | string;
  leaveQuota?: number | string;
  remainingLeaves?: number | string;
}

export interface LeaveSummaryResponse {
  data?: LeaveSummary[];
  pagination?: Pagination;
}
