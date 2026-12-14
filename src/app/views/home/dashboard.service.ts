import { Injectable } from "@angular/core";
import { ApiService } from "../../common/api.service";
import { Observable } from "rxjs";
import { Dashboard } from "../../model/dashboard";
import {
  CompanyServiceResponse,
  Pagination,
} from "../../model/company-service";
import { EmployeeResponse } from "../../model/employe";
import { ServiceCategory } from "../../model/service-category";
import { ServiceFilterRequest } from "../../model/service-filter-request";
import { InvoiceInsightsResponse } from "../../model/invoice-insight";
import { ServiceInsightsResponse } from "../../model/service-insight";
import { LeaveInsightsResponse } from "../../model/leave-insight";
import { MarketingDashboard } from "../../model/marketing-dashboard";
import { ProposalInsightsResponse } from "../../model/proposal-insight";
import { LeadAnalyticsResponse } from "../../model/lead-analytics";
import { InvoiceAnalyticsResponse } from "../../model/invoice-analytics-response";
import {
  RemarksListFilter,
  RemarksListResponse,
  RemarksOverview,
  RemarkType,
  ServiceDashboardFilter,
  ServiceDashboardResponse,
  ServiceRemark,
} from "../../model/service-dashboard";
import { HttpEvent } from "@angular/common/http";

export interface EmployeeInsightsParams {
  employeeIdFromClient?: string;
  fromDate?: string;
  toDate?: string;
}

@Injectable({
  providedIn: "root",
})
export class DashboardService {
  private companyServiceEndpoint = "company-services";
  private employeesEndpoint = "employees";
  private serviceCategoryUrl = "services/categories";
  private invoiceInsightsUrl = "invoice-insights";
  private serviceInsightsUrl = "service-insights";
  private leaveInsightsUrl = "leave-insights";
  private proposalInsightsUrl = "proposal-insights";
  private analyticsUrl = "lead-analytics";

  constructor(private apiService: ApiService) {}

  getStats(employeeId?: string | null): Observable<Dashboard> {
    if (employeeId) {
      return this.apiService.get<Dashboard>(
        `dashboard/stats?employeeId=${employeeId}`,
      );
    } else {
      return this.apiService.get<Dashboard>("dashboard/stats");
    }
  }

  getInReviewStats(): Observable<Dashboard> {
    return this.apiService.get<Dashboard>("dashboard/in-review");
  }

  getNoReportsStats(): Observable<{
    numberOfFinancialAuditServicesWithoutReports: number;
    numberOfAllServicesWithoutReports: number;
  }> {
    return this.apiService.get<{
      numberOfFinancialAuditServicesWithoutReports: number;
      numberOfAllServicesWithoutReports: number;
    }>("dashboard/audits-without-reports");
  }

  getLeaveRequsetStats(): Observable<{ leaveRequest: string | number }> {
    return this.apiService.get<{ leaveRequest: string | number }>(
      "dashboard/sidebar",
    );
  }

  getProposalStats(): Observable<{ proposalInReview: string | number }> {
    return this.apiService.get<{ proposalInReview: string | number }>(
      "dashboard/proposal-count",
    );
  }

  getServicesToGenerateCount(): Observable<{
    servicesToGenerate: string | number;
  }> {
    return this.apiService.get<{ servicesToGenerate: string | number }>(
      "dashboard/services-to-generate-count",
    );
  }

  getAllCompanyServices(
    filter: ServiceFilterRequest,
    pagination?: Pagination,
  ): Observable<CompanyServiceResponse> {
    return this.apiService.post<CompanyServiceResponse>(
      `${this.companyServiceEndpoint}/services`,
      { filter, page: pagination?.currentPage, pageSize: pagination?.pageSize },
    );
  }

  getAllEmployees(): Observable<EmployeeResponse> {
    let url = `${this.employeesEndpoint}?page=1&pageSize=999999`;
    return this.apiService.get<EmployeeResponse>(url);
  }

  getCategories(): Observable<ServiceCategory[]> {
    return this.apiService.get<ServiceCategory[]>(this.serviceCategoryUrl);
  }

  getInvoiceInsights(): Observable<InvoiceInsightsResponse> {
    return this.apiService.post<InvoiceInsightsResponse>(
      `${this.invoiceInsightsUrl}/overview`,
      {},
    );
  }

  getServiceInsights(): Observable<ServiceInsightsResponse> {
    return this.apiService.post<ServiceInsightsResponse>(
      `${this.serviceInsightsUrl}/overview`,
      {},
    );
  }

  getInvoiceInsightsForEmployee(
    params?: EmployeeInsightsParams,
  ): Observable<InvoiceInsightsResponse> {
    return this.apiService.post<InvoiceInsightsResponse>(
      `${this.invoiceInsightsUrl}/employee`,
      params,
    );
  }

  getServiceInsightsForEmployee(
    params?: EmployeeInsightsParams,
  ): Observable<ServiceInsightsResponse> {
    return this.apiService.post<ServiceInsightsResponse>(
      `${this.serviceInsightsUrl}/employee`,
      params,
    );
  }

  getLeaveInsights(): Observable<LeaveInsightsResponse> {
    return this.apiService.post<LeaveInsightsResponse>(
      `${this.leaveInsightsUrl}/overview`,
      {},
    );
  }

  getLeaveInsightsForEmployee(
    params?: EmployeeInsightsParams,
  ): Observable<LeaveInsightsResponse> {
    return this.apiService.post<LeaveInsightsResponse>(
      `${this.leaveInsightsUrl}/employee`,
      params,
    );
  }

  getMarketingStats(): Observable<MarketingDashboard> {
    return this.apiService.get<MarketingDashboard>("marketing-dashboard/stats");
  }

  getMarketingInsights(): Observable<ProposalInsightsResponse> {
    return this.apiService.post<ProposalInsightsResponse>(
      `${this.proposalInsightsUrl}/overview`,
      {},
    );
  }

  getServiceRequestStats(): Observable<{
    serviceRequestCount: string | number;
  }> {
    return this.apiService.get<{ serviceRequestCount: string | number }>(
      "dashboard/service-request-count",
    );
  }

  getCompanyServicesCountByCategories(
    companies: string[],
  ): Observable<ServiceInsightsResponse> {
    return this.apiService.post<ServiceInsightsResponse>(
      `${this.serviceInsightsUrl}/categories/company`,
      { companies },
    );
  }

  getLeadAnalytics(
    params: Record<string, string | string[]>,
  ): Observable<LeadAnalyticsResponse> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (Array.isArray(val)) {
        val.forEach((v) => query.append(key, v)); // employeeIds[]=...&employeeIds[]=...
      } else {
        query.set(key, val);
      }
    });
    return this.apiService.get<LeadAnalyticsResponse>(
      `${this.analyticsUrl}/leads?${query}`,
    );
  }

  getUpcomingDeadlineServices(
    pagination: Pagination,
  ): Observable<CompanyServiceResponse> {
    return this.apiService.post<CompanyServiceResponse>(
      "cron/get-upcoming-deadline-services",
      pagination,
    );
  }

  getNoCompanyDetailStats(): Observable<{
    numberOfCompaniesWithoutDetails: number;
  }> {
    return this.apiService.get<{
      numberOfCompaniesWithoutDetails: number;
      numberOfAllServicesWithoutReports: number;
    }>("dashboard/pending-company-details-count");
  }

  getInvoiceAnalytics(
    params: Record<string, string | string[]>,
  ): Observable<InvoiceAnalyticsResponse> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (Array.isArray(val)) {
        val.forEach((v) => query.append(key, v));
      } else {
        query.set(key, val);
      }
    });
    return this.apiService.get<InvoiceAnalyticsResponse>(
      `${this.invoiceInsightsUrl}/analytics?${query}`,
    );
  }

  getServiceDashboard(payload: {
    filter: ServiceDashboardFilter;
    summaryFilter: ServiceDashboardFilter;
    isTopFilterChange: boolean;
    page?: number;
    pageSize?: number;
  }): Observable<ServiceDashboardResponse> {
    return this.apiService.post<ServiceDashboardResponse>(
      `${this.serviceInsightsUrl}/services/dashboard`,
      payload,
    );
  }

  addServiceRemark(payload: {
    companyServiceId: number;
    remark: string;
    remarkType: RemarkType;
    attachments?: File[];
  }): Observable<HttpEvent<{ message: string; remarkId: number }>> {
    const formData = new FormData();
    formData.append("companyServiceId", `${payload.companyServiceId}`);
    formData.append("remark", payload.remark);
    formData.append("remarkType", payload.remarkType);

    for (const file of payload.attachments ?? []) {
      formData.append("attachments", file);
    }

    return this.apiService.upload<{ message: string; remarkId: number }>(
      `${this.serviceInsightsUrl}/services/dashboard/remarks`,
      formData,
    );
  }

  getServiceRemarks(
    companyServiceId: number,
  ): Observable<{ data: ServiceRemark[] }> {
    return this.apiService.get<{ data: ServiceRemark[] }>(
      `${this.serviceInsightsUrl}/services/dashboard/remarks/${companyServiceId}`,
    );
  }

  getAllRemarks(filter: RemarksListFilter): Observable<RemarksListResponse> {
    return this.apiService.post<RemarksListResponse>(
      `${this.serviceInsightsUrl}/services/dashboard/remarks/list`,
      { filter },
    );
  }

  getRemarksOverview(filter: RemarksListFilter): Observable<RemarksOverview> {
    return this.apiService.post<RemarksOverview>(
      `${this.serviceInsightsUrl}/services/dashboard/remarks/overview`,
      { filter },
    );
  }

  updateServiceRemark(payload: {
    remarkId: number;
    remark?: string;
    remarkType?: RemarkType;
    removeAttachmentIds?: number[];
    attachments?: File[];
  }): Observable<HttpEvent<any>> {
    console.log("updateServiceRemark payload:", payload);
    const formData = new FormData();
    if (payload.remarkId !== undefined)
      formData.append("remarkId", `${payload.remarkId}`);
    if (payload.remark !== undefined) formData.append("remark", payload.remark);
    if (payload.remarkType !== undefined)
      formData.append("remarkType", payload.remarkType);
    if (payload.removeAttachmentIds?.length) {
      formData.append(
        "removeAttachmentIds",
        JSON.stringify(payload.removeAttachmentIds),
      );
    }
    (payload.attachments || []).forEach((file) =>
      formData.append("attachments", file),
    );

    return this.apiService.upload<{ message: string; remarkId: number }>(
      `${this.serviceInsightsUrl}/services/dashboard/remarks/edit`,
      formData,
    );
  }

  deleteServiceRemark(remarkId: number): Observable<any> {
    return this.apiService.post(
      `${this.serviceInsightsUrl}/services/dashboard/remarks/delete`,
      { remarkId },
    );
  }
}
