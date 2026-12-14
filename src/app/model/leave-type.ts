export interface LeaveType {
  id?: string;
  name: string;
  description?: string;
  days?: number;
}

export interface LeaveTypeResponse {
  data?: LeaveType[];
}
