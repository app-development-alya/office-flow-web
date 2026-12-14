import { Injectable } from "@angular/core";
import { filter, map, Observable } from "rxjs";
import { ApiService } from "../../common/api.service";
import { AiResponse } from "./ai-chat.component";
import { InvoiceDraft } from "../../model/invoice-draft";
import { LeadDraft } from "../../model/lead";
import { CompanyDraft } from "../../model/company";
import { HttpEvent, HttpEventType, HttpResponse } from "@angular/common/http";

@Injectable({
  providedIn: "root",
})
export class AIManager {
  private endpoint = "ai/";

  constructor(private apiService: ApiService) {}

  askGemini(question: string, conversationId?: string): Observable<AiResponse> {
    return this.apiService.post<AiResponse>(
      `${this.endpoint}invoice-insights`,
      { question, conversationId },
    );
  }
  generateInvoiceDraft(
    companyServiceId: string | undefined,
    prompt: string,
  ): Observable<InvoiceDraft> {
    return this.apiService.post<InvoiceDraft>(
      `${this.endpoint}/invoice-draft`,
      { companyServiceId, prompt },
    );
  }

  // generateLeadDraft(text: string): Observable<LeadDraft> {
  //   return this.apiService.post<LeadDraft>(`${this.endpoint}/lead-draft`, {
  //     text,
  //   });
  // }

  generateCompanyDraft(
    text: string,
    file?: File | null,
  ): Observable<CompanyDraft> {
    const formData = new FormData();
    formData.append("text", text ?? "");
    if (file) formData.append("file", file);

    return this.apiService
      .upload<CompanyDraft>(`${this.endpoint}/company-draft`, formData)
      .pipe(
        filter(
          (e): e is HttpResponse<CompanyDraft> =>
            e.type === HttpEventType.Response,
        ),
        map((e) => e.body as CompanyDraft),
      );
  }

  generateLeadDraft(text: string, file?: File | null): Observable<LeadDraft> {
    const formData = new FormData();
    formData.append("text", text ?? "");
    if (file) formData.append("file", file);

    return this.apiService
      .upload<LeadDraft>(`${this.endpoint}/lead-draft`, formData)
      .pipe(
        filter(
          (e): e is HttpResponse<LeadDraft> =>
            e.type === HttpEventType.Response,
        ),
        map((e) => e.body as LeadDraft),
      );
  }
}
