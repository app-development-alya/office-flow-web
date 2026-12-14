export interface HolidayFilterRequest {
  employees?: string[];
  date?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  employeeId?: string | number;
  regionId?: string;
}
