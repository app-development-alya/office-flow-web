export interface LeadActivityLog {
  id: string;
  message: string;
  timestamp: string;
  user?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  details: LogDetails;
}

export type LogDetails =
  | { action: "create" }
  | { action: "delete" }
  | { action: "convert" }
  | { action: "reject" }
  | { action: "send_questionnaire"; inviteId: string }
  | { action: "questionnaire_response"; inviteId: string }
  | { field: string; oldValue: string | null; newValue: string | null };
