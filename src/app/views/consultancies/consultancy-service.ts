import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import {
  Consultancy,
  ConsultancyResponse,
  toConsultancyRequest,
} from "../../model/consultancy";
import { ApiService } from "../../common/api.service";
import { Pagination } from "../../model/company-service";
import { Company, toCompanyRequest } from "../../../app/model/company";
import { HttpEvent } from "@angular/common/http";
import { ServiceDocument } from "../../model/service-document";
import { ConsultanyAgreement } from "../../model/consultancy-agreement";

@Injectable({
  providedIn: "root",
})
export class ConsultancyService {
  private endpoint = "consultancies";

  constructor(private apiService: ApiService) {}

  getConsultancies(
    pagination: Pagination,
    searchTerm?: string
  ): Observable<ConsultancyResponse> {
    let url = `${this.endpoint}?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    if (searchTerm) {
      url = `${url}&search=${searchTerm}`;
    }

    return this.apiService.get<ConsultancyResponse>(url);
  }

  getAllConsultancies(): Observable<ConsultancyResponse> {
    let url = `${this.endpoint}?page=1&pageSize=999999`;

    return this.apiService.get<ConsultancyResponse>(url);
  }

  addConsultancy(company: Consultancy): Observable<{ company: Consultancy }> {
    return this.apiService.post<{ company: Consultancy }>(
      this.endpoint,
      toConsultancyRequest(company)
    );
  }

  getConsultancy(id: string): Observable<Consultancy> {
    return this.apiService.get<Consultancy>(`${this.endpoint}/${id}`);
  }

  updateConsultancy(company: Consultancy): Observable<Consultancy> {
    return this.apiService.put<Consultancy>(
      `${this.endpoint}/${company.id}`,
      toConsultancyRequest(company)
    );
  }

  deleteConsultancy(id: string): Observable<Consultancy> {
    return this.apiService.delete<Consultancy>(`${this.endpoint}/${id}`);
  }

  getConsultanciesOfCompany(
    companyId: string | number
  ): Observable<Consultancy[]> {
    return this.apiService.get<Consultancy[]>(
      `${this.endpoint}/company/${companyId}`
    );
  }

  addCompanyForConsultancy(
    company: Company,
    consultancyId: string | number
  ): Observable<{ company: Consultancy }> {
    let companyRequest = toCompanyRequest(company);
    return this.apiService.post<{ company: Company }>(
      `${this.endpoint}/add-company`,
      {
        company: companyRequest,
        consultancyId: consultancyId,
      }
    );
  }

  uploadAgreement(
    consultancyId?: string,
    description?: string,
    file?: File
  ): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append("file", file ?? "");
    formData.append("consultancyId", consultancyId ?? "");
    formData.append("description", description ?? "");

    return this.apiService.upload<any>(
      `${this.endpoint}/upload-agreement`,
      formData
    );
  }

  deleteAgreement(id?: string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(
      `${this.endpoint}/delete-agreement/${id}`
    );
  }

  getAgreementDownloadUrl(
    consultancyId?: string,
    id?: string
  ): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.endpoint}/download-agreement`,
      {
        consultancyId,
        id,
      }
    );
  }

  getAgreements(consultancyId?: string): Observable<ConsultanyAgreement[]> {
    return this.apiService.get<ConsultanyAgreement[]>(
      `${this.endpoint}/agreements/${consultancyId}`
    );
  }
}
