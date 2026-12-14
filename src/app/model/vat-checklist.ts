export interface VatChecklist {
  id?: string;
  companyServiceId?: string;
  hasRegisteredForVAT?: number; // 0 or 1
  revenueLast12Months?: number | null;
  requiresDeregistration?: number; // 0 or 1
  deregistrationInformed?: number; // 0 or 1
  clientEmailSent?: number; // 0 or 1
  notes?: string | null;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface GetVatChecklistResponse {
  isVatChecklistNeeded?: boolean;
  shouldShowVATRegistration?: boolean;
  checklist?: VatChecklist;
}
