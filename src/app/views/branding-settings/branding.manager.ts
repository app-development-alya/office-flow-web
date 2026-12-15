import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ApiService } from "../../common/api.service";
import {
  Branding,
  BrandingResponse,
  SignatureResponse,
  SignaturesResponse,
} from "../../model/branding";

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
}
