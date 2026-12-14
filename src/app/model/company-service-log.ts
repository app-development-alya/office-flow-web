import { Employee } from "./employe";
import { Phase, Status } from "./service";

export interface CompanyServiceActivityLog {
  id?: string;
  message?: string;
  timestamp?: string | Date; // ISO date string
  user?: {
    firstName?: string;
    lastName?: string;
  };
  details?: LogDetails;
}

export type LogDetails =
  | {
      action: "create";
    }
  | {
      action: "delete";
    }
  | {
      action: "generate";
    }
  | {
      action: "modify";
    }
  | {
      action: "upload";
    }
  | {
      field: "status";
      oldValue: Status | null;
      newValue: Status | null;
    }
  | {
      field: "assignee";
      oldValue: Employee | null;
      newValue: Employee;
    }
  | { field: "reviewer"; oldValue: Employee | null; newValue: Employee }
  | {
      field: "phase";
      oldValue: Phase | null;
      newValue: Phase;
    }
  | {
      field: string; // covers remarks, date fields, and any other fields
      oldValue: string | null;
      newValue: string | null;
    };
