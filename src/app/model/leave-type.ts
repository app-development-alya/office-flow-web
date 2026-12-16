export interface LeaveType {
  id?: string;
  name: string;
  description?: string;
  days?: number;
  /** The employee must attach a supporting document */
  requiresDocument?: boolean | number;
  /** Weekend days inside the leave count as leave days */
  countsWeekends?: boolean | number;
  /** Payroll deducts these days (loss of pay) */
  isUnpaid?: boolean | number;
  /** How many days ahead the leave must be requested; 0 means no notice */
  noticeDays?: number;
  /** Super admins and HR admins get a reminder before it starts */
  remindBeforeStart?: boolean | number;
}

export interface LeaveTypeResponse {
  data?: LeaveType[];
}
