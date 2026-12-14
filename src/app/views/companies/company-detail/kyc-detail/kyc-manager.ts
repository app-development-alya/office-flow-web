import { Injectable } from "@angular/core";
import { HttpClient, HttpEvent } from "@angular/common/http";
import { Observable } from "rxjs";
import { ApiService } from "../../../../common/api.service";
import { setTo1pmLocalTime } from "../../../../../app/model/company-service";
import { KYC } from "../../../../../app/model/kyc";

@Injectable({
  providedIn: "root",
})
export class KYCManager {
  private kycEndpoint = "kyc";

  constructor(private apiService: ApiService) {}

  uploadKYC(
    companyId?: string,
    description?: string,
    file?: File,
    type?: string,
    expiry?: string,
    goamlRunBy?: string,
    isKYC?: boolean,
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();
    let formattedExpiryDate: string | null = null;
    if (expiry) {
      formattedExpiryDate = setTo1pmLocalTime(new Date(expiry));
    }

    let formattedGOAMLRunBy: string | null = null;
    if (goamlRunBy) {
      formattedGOAMLRunBy = setTo1pmLocalTime(new Date(goamlRunBy));
    }

    formData.append("file", file ?? "");
    formData.append("companyId", companyId ?? "");
    formData.append("description", description ?? "");
    formData.append("type", type ?? "");
    formData.append("expiry", formattedExpiryDate ?? "");
    formData.append("goamlRunBy", goamlRunBy ?? "");
    formData.append("isKYC", isKYC ? "true" : "false");

    return this.apiService.upload<any>(`${this.kycEndpoint}/upload`, formData);
  }

  deleteDocument(id?: string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(
      `${this.kycEndpoint}/delete-file/${id}`,
    );
  }

  getKYCDownloadUrlForService(
    companyId?: string,
    id?: string,
  ): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.kycEndpoint}/download`,
      { companyId, id },
    );
  }

  getDocuments(companyId?: string): Observable<KYC[]> {
    return this.apiService.get<KYC[]>(
      `${this.kycEndpoint}/documents/${companyId}`,
    );
  }

  replaceKYC(
    id: string,
    companyId: string | undefined,
    description: string,
    file: File,
    type: string | undefined,
    expiry: Date | null,
    goamlRunBy: Date | null,
    isKYC: boolean,
  ) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("companyId", companyId || "");
    formData.append("description", description);
    if (type) formData.append("type", type);
    if (expiry) formData.append("expiry", expiry.toISOString().split("T")[0]);
    if (goamlRunBy)
      formData.append("goamlRunBy", goamlRunBy.toISOString().split("T")[0]);
    formData.append("isKYC", isKYC.toString());

    return this.apiService.upload<any>(
      `${this.kycEndpoint}/replace/${id}`,
      formData,
    );
  }

  downloadAllDocumentsAsZip(companyId?: string): Observable<Blob> {
    return this.apiService.getBlob(
      `${this.kycEndpoint}/download-all/${companyId}`,
    );
  }
}
