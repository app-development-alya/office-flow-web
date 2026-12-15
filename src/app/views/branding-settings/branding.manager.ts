import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ApiService } from "../../common/api.service";
import {
  Branding,
  BrandingResponse,
  MailAccountRequest,
  MailAccountsResponse,
  SignatureResponse,
  SignaturesResponse,
} from "../../model/branding";
import {
  AiSettingsRequest,
  AiSettingsResponse,
  AiStatusResponse,
} from "../../model/ai-settings";

/** Branding saved by the super admin. GET public/branding is read with fetch in BrandingService. */
@Injectable({ providedIn: "root" })
export class BrandingManager {
  private endPoint = "branding";

  constructor(private apiService: ApiService) {}

  /** Everything, including the stamp, bank details and proposal wording. Any logged-in user. */
  getBranding(): Observable<BrandingResponse> {
    return this.apiService.get<BrandingResponse>(this.endPoint);
  }

  /** Super admin only. */
  saveBranding(branding: Branding): Observable<BrandingResponse> {
    return this.apiService.put<BrandingResponse>(this.endPoint, { branding });
  }

  /** Super admin only. */
  getSignatures(): Observable<SignaturesResponse> {
    return this.apiService.get<SignaturesResponse>(
      `${this.endPoint}/signatures`,
    );
  }

  /** Any logged-in user, to sign the documents they generate. */
  getSignature(email: string): Observable<SignatureResponse> {
    return this.apiService.get<SignatureResponse>(
      `${this.endPoint}/signatures/${encodeURIComponent(email)}`,
    );
  }

  /** Super admin only. */
  saveSignature(email: string, image: string): Observable<unknown> {
    return this.apiService.put(
      `${this.endPoint}/signatures/${encodeURIComponent(email)}`,
      { image },
    );
  }

  /** Super admin only. */
  deleteSignature(email: string): Observable<unknown> {
    return this.apiService.delete(
      `${this.endPoint}/signatures/${encodeURIComponent(email)}`,
    );
  }

  /** Super admin only. Passwords are never returned. */
  getMailAccounts(): Observable<MailAccountsResponse> {
    return this.apiService.get<MailAccountsResponse>(
      `${this.endPoint}/mail-accounts`,
    );
  }

  /** Super admin only. */
  saveMailAccount(
    account: MailAccountRequest,
    id?: number,
  ): Observable<MailAccountsResponse> {
    return id
      ? this.apiService.put<MailAccountsResponse>(
          `${this.endPoint}/mail-accounts/${id}`,
          account,
        )
      : this.apiService.post<MailAccountsResponse>(
          `${this.endPoint}/mail-accounts`,
          account,
        );
  }

  /** Super admin only. */
  deleteMailAccount(id: number): Observable<MailAccountsResponse> {
    return this.apiService.delete<MailAccountsResponse>(
      `${this.endPoint}/mail-accounts/${id}`,
    );
  }

  /** Any logged-in user: which AI features to show. */
  getAiStatus(): Observable<AiStatusResponse> {
    return this.apiService.get<AiStatusResponse>(`${this.endPoint}/ai/status`);
  }

  /** Super admin only. The key itself is never returned. */
  getAiSettings(): Observable<AiSettingsResponse> {
    return this.apiService.get<AiSettingsResponse>(`${this.endPoint}/ai`);
  }

  /** Super admin only. */
  saveAiSettings(settings: AiSettingsRequest): Observable<AiSettingsResponse> {
    return this.apiService.put<AiSettingsResponse>(
      `${this.endPoint}/ai`,
      settings,
    );
  }

  /** Super admin only. Checks the saved key with a tiny request. */
  testAiSettings(): Observable<{ message?: string }> {
    return this.apiService.post<{ message?: string }>(
      `${this.endPoint}/ai/test`,
      {},
    );
  }

  /** Super admin only. Sends a test email to the super admin. */
  testMailAccount(id: number): Observable<{ message?: string }> {
    return this.apiService.post<{ message?: string }>(
      `${this.endPoint}/mail-accounts/${id}/test`,
      {},
    );
  }
}
