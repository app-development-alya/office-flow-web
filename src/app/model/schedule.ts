import { Pagination } from "./company-service";
import { Availability, Employee } from "./employe";

export interface Schedule {
  id?: number;
  serviceName?: string;
  serviceNumber?: string;
  serviceCompanyName?: string;
  statusName?: string;
  taskCompanyName?: string;
  description?: string;
  remarks?: string;
  isService?: boolean;
  userRole?: string;
  employeeFirstName?: string;
  employeeLastName?: string;
  designation?: string;
  employeeId?: string;
  timeSpend?: string;
  timeSpendInMinutes?: number;
  scheduleDate?: string;
  isLeave?: boolean;
  leaveTypeId?: number;
  reason?: string;
  numberOfDays?: number;
  leaveTypeName?: string;
  startDate?: string;
  endDate?: string;
  fromDate?: string;
  toDate?: string;
  partnerAllocatedHoursInMinutes?: number;
  managerAllocatedHoursInMinutes?: number;
  staffAllocatedHoursInMinutes?: number;
  partnerAllocatedHours?: string;
  managerAllocatedHours?: string;
  staffAllocatedHours?: string;
}

export interface ScheduleResponse {
  data?: Schedule[];
  pagination?: Pagination;
}

export interface ScheduleExportResponse {
  data?: ScheduleExport[];
}

export interface ScheduleExport {
  date?: string;
  schedules?: Schedule[];
  employees?: Employee[];
  availability?: Availability[];
}

export type RoleGroupKey = "partner" | "manager" | "staff";

export interface TimeLogEntry {
  id: number;
  timeSpendInMinutes: number;
  timeSpend?: string;
  loggedAt: string; // schedules.updatedAt
}

export interface EmployeeTimeLog {
  employeeId: number | string;
  employeeFirstName?: string;
  employeeLastName?: string;
  designation?: string;
  userRole?: string;
  totalTimeSpendInMinutes: number;
  totalTimeSpend?: string;
  entries: TimeLogEntry[];
}

export interface RoleGroupTimeLog {
  allocatedInMinutes: number;
  allocated?: string;
  usedInMinutes: number;
  used?: string;
  employees: EmployeeTimeLog[];
}

export interface ServiceTimeLog {
  partner: RoleGroupTimeLog;
  manager: RoleGroupTimeLog;
  staff: RoleGroupTimeLog;
}

export interface ServiceTimeLogResponse {
  data?: ServiceTimeLog;
}
