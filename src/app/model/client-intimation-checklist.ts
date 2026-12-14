export interface ClientIntimationChecklist {
  id?: string;
  companyServiceId?: string;
  hasIntimatedClient?: number; // 0 or 1 — replaces the 3 separate fields
  notes?: string | null;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface GetClientIntimationResponse {
  isClientIntimationNeeded?: boolean;
  shouldShowClientIntimation?: boolean;
  checklist?: ClientIntimationChecklist;
}
