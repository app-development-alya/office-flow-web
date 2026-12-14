import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ApiService } from "../../../common/api.service";
import { Company, toCompanyRequest } from "../../../model/company";
import {
  CompanyService,
  CompanyServiceRequest,
  Pagination,
  toCompanyServiceRequest,
} from "../../../model/company-service";
import { Lead, LeadResponse, toLeadRequest } from "../../../model/lead";
import {
  ServiceRequest,
  ServiceRequestResponse,
} from "../../../model/service-request";
import { ServiceFilterRequest } from "src/app/model/service-filter-request";

@Injectable({
  providedIn: "root",
})
export class ServiceRequestManager {
  private endpoint = "mobile/company-services";

  constructor(private apiService: ApiService) {}

  getServiceRequests(
    filter: ServiceFilterRequest,
    pagination?: Pagination
  ): Observable<ServiceRequestResponse> {
    let page = pagination?.currentPage || 1;
    let pageSize = pagination?.pageSize || 999999;
    let url = `${this.endpoint}/get-all?page=${page}&pageSize=${pageSize}`;

    return this.apiService.post<ServiceRequestResponse>(url, filter);
  }

  deleteRequest(id: string): Observable<ServiceRequest> {
    return this.apiService.delete<ServiceRequest>(`${this.endpoint}/${id}`);
  }

  getRequest(id: string): Observable<ServiceRequest> {
    return this.apiService.get<ServiceRequest>(`${this.endpoint}/${id}`);
  }

  updateRequest(request: ServiceRequest): Observable<ServiceRequest> {
    return this.apiService.put<ServiceRequest>(
      `${this.endpoint}/${request.id}`,
      {}
    );
  }

  convertToService(
    lead?: Lead,
    regionIds: number[] = []
  ): Observable<{ company: Company }> {
    return this.apiService.post<{ company: Company }>(
      `${this.endpoint}/convert`,
      { ...lead, regionIds }
    );
  }

  createService(
    reqestBody: CompanyServiceRequest,
    serviceRequestId: string | number
  ): Observable<{ companyService: CompanyService }> {
    return this.apiService.post<{ companyService: Company }>(
      `${this.endpoint}/create-service`,
      {
        ...reqestBody,
        serviceRequestId,
      }
    );
  }

  updateStatus(
    status: number,
    serviceRequestId: string | number,
    companyId?: string
  ): Observable<string> {
    return this.apiService.put<string>(`${this.endpoint}/update-status`, {
      status,
      serviceRequestId,
      companyId,
    });
  }
}
