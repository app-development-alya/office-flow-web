import { Employee } from "./employe";

export interface LeaveTypeBreakdown {
  leaveTypeId: number;
  leaveTypeName: string;
  totalLeaves: number;
  totalDaysTaken: number;
}

export interface MonthWiseLeave {
  month: string; // e.g., "Jan"
  totalLeaves: number;
  totalDaysTaken: number;
  leaveTypes: LeaveTypeBreakdown[]; // Changed from optional to required
}

export interface EmployeeWiseLeave {
  employee: Employee;
  totalLeaves: number;
  totalDaysTaken: number;
  leaveTypes: LeaveTypeBreakdown[];
}

export interface LeaveInsights {
  monthWise: MonthWiseLeave[];
  employeeWise: EmployeeWiseLeave[]; // Changed from optional to required
  leaveTypes: LeaveTypeBreakdown[];
}

export interface LeaveInsightsResponse {
  data: LeaveInsights;
}
