import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ApiService } from "../../common/api.service";
import {
  GetVatChecklistResponse,
  VatChecklist,
} from "../../model/vat-checklist";

import {
  ClientIntimationChecklist,
  GetClientIntimationResponse,
} from "../../model/client-intimation-checklist";

@Injectable({
  providedIn: "root",
})
export class AccountingService {
  // Base endpoint - consistent with your backend
  private baseUrl = "accounting/vat-checklist";
  private clientIntimationUrl = "accounting/client-intimation-checklist";
  constructor(private apiService: ApiService) {}

  submitVatChecklist(payload: {
    companyServiceId: string;
    hasRegisteredForVAT: boolean;
    revenueLast12Months?: number | null;
    notes?: string | null;
    email?: string;
    cc?: string;
  }): Observable<VatChecklist> {
    return this.apiService.post<VatChecklist>(this.baseUrl, payload);
  }

  validateAccountingCompletion(
    companyServiceId: string,
  ): Observable<GetVatChecklistResponse> {
    if (!companyServiceId) {
      throw new Error("companyServiceId is required");
    }

    const url = `${this.baseUrl}/status/${companyServiceId}`;
    return this.apiService.get<GetVatChecklistResponse>(url);
  }

  submitClientIntimationChecklist(payload: {
    companyServiceId: string;
    hasIntimatedClient: boolean;
    notes?: string | null;
  }): Observable<ClientIntimationChecklist> {
    return this.apiService.post<ClientIntimationChecklist>(
      this.clientIntimationUrl,
      payload,
    );
  }

  validateClientIntimation(
    companyServiceId: string,
  ): Observable<GetClientIntimationResponse> {
    if (!companyServiceId) {
      throw new Error("companyServiceId is required");
    }
    return this.apiService.get<GetClientIntimationResponse>(
      `${this.clientIntimationUrl}/status/${companyServiceId}`,
    );
  }
}
