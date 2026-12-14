export interface LeaveFilterRequest {
  employees?: string[];
  date?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  employeeId?: string | number;
  regionId?: string | number;
  year?: string | number;
}
