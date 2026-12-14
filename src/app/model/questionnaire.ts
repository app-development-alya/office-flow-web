// models/questionnaire.model.ts
export type QuestionType =
  | "text"
  | "textarea"
  | "select"
  | "radio"
  | "checkbox"
  | "number"
  | "date";

export interface QuestionnaireQuestion {
  id: string;
  label: string;
  type: QuestionType;
  required: boolean;
  options?: string[];
  source?: "common" | "custom";
}

export interface QuestionnaireTemplate {
  id: string;
  name: string;
  questions: QuestionnaireQuestion[];
  createdAt: string;
}

export interface QuestionnaireInvite {
  inviteId: string;
  title: string;
  status: "sent" | "opened" | "completed" | "expired";
  expiresAt: string;
  createdAt: string;
  completedAt: string | null;
  submittedAt: string | null;
}

export interface QuestionnaireInviteDetail {
  inviteId: string;
  title: string;
  status: string;
  sentAt: string;
  expiresAt: string;
  completedAt: string | null;
  questions: QuestionnaireQuestion[];
  answers: Record<string, any> | null;
  submittedAt: string | null;
  source: "automated" | "manual" | null;
  enteredBy: { id: string; name: string } | null;
}

export interface PublicQuestionnaire {
  questions: QuestionnaireQuestion[];
}
