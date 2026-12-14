export interface LeaveActivityLog {
  id?: string;
  message?: string;
  header?: string;
  detail?: string;
  timestamp?: string | Date; // ISO date string
  actionType?: "create" | "delete" | "modify" | "generate";
  user?: {
    firstName?: string;
    lastName?: string;
  };
  details?: LogDetails[];
}

export interface LogDetails {
  action?: string;
  fieldName?: string;
  field?: string;
  oldValue?: string | null;
  newValue?: string | null;
}
