import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ApiService } from "../../../common/api.service";
import { Company, toCompanyRequest } from "../../../model/company";
import { Pagination } from "../../../model/company-service";
import { Lead, LeadResponse, toLeadRequest } from "../../../model/lead";
import {
  QuestionnaireInvite,
  QuestionnaireInviteDetail,
  QuestionnaireTemplate,
} from "../../../model/questionnaire";
import { LeadActivityLog } from "../../../model/lead-log";
import {
  SearchQuery,
  SearchResponse,
  EnrichResponse,
} from "../../../model/lead-discovery";

@Injectable({
  providedIn: "root",
})
export class LeadManager {
  private endpoint = "leads";
  private templateEndpoint = "questionnaire-templates";
  private leadDiscoveryEndpoint = "lead-discovery";
  constructor(private apiService: ApiService) {}

  getLeads(
    searchTerm?: string,
    fromDate?: Date | null,
    toDate?: Date | null,
    source?: string,
    selectedStatuses: any[] = [],
    selectedEmployees: string[] = [],
    pagination?: Pagination,
  ): Observable<LeadResponse> {
    let page = pagination?.currentPage || 1;
    let pageSize = pagination?.pageSize || 999999;
    let url = `${this.endpoint}?page=${page}&pageSize=${pageSize}`;

    if (searchTerm && searchTerm.trim() !== "") {
      url = `${url}&search=${encodeURIComponent(searchTerm)}`;
    }

    if (fromDate) {
      url = `${url}&fromDate=${encodeURIComponent(fromDate?.toISOString())}`;
    }

    if (toDate) {
      url = `${url}&toDate=${encodeURIComponent(toDate?.toISOString())}`;
    }

    if (source) {
      url = `${url}&source=${encodeURIComponent(source)}`;
    }
    if (selectedStatuses && selectedStatuses.length > 0) {
      selectedStatuses.forEach((status) => {
        url = `${url}&status=${encodeURIComponent(status.value)}`;
      });
    }

    if (selectedEmployees && selectedEmployees.length > 0) {
      selectedEmployees.forEach((emp) => {
        url = `${url}&employees=${encodeURIComponent(emp)}`;
      });
    }

    return this.apiService.get<LeadResponse>(url);
  }

  addLead(lead: Lead): Observable<{ lead: Lead }> {
    return this.apiService.post<{ lead: Lead }>(
      this.endpoint,
      toLeadRequest(lead),
    );
  }

  deleteLead(id: string): Observable<Lead> {
    return this.apiService.delete<Lead>(`${this.endpoint}/${id}`);
  }

  getLead(leadId: string): Observable<Lead> {
    return this.apiService.get<Lead>(`${this.endpoint}/${leadId}`);
  }

  updateLead(lead: Lead): Observable<Lead> {
    return this.apiService.put<Lead>(
      `${this.endpoint}/${lead.id}`,
      toLeadRequest(lead),
    );
  }

  convertToClient(
    lead?: Lead,
    regionIds: number[] = [],
  ): Observable<{ company: Company }> {
    return this.apiService.post<{ company: Company }>(
      `${this.endpoint}/convert`,
      { ...lead, regionIds },
    );
  }

  rejectLead(lead?: Lead): Observable<{ company: Company }> {
    return this.apiService.post<{ company: Company }>(
      `${this.endpoint}/reject`,
      lead,
    );
  }

  getTemplates(): Observable<QuestionnaireTemplate[]> {
    return this.apiService.get<QuestionnaireTemplate[]>(this.templateEndpoint);
  }

  createTemplate(payload: { name: string; questions: any[] }): Observable<any> {
    return this.apiService.post(this.templateEndpoint, payload);
  }

  editTemplate(
    id: string,
    payload: { name: string; questions: any[] },
  ): Observable<any> {
    return this.apiService.put(`${this.templateEndpoint}/${id}`, payload);
  }

  deleteTemplate(id: string): Observable<any> {
    return this.apiService.delete(`${this.templateEndpoint}/${id}`);
  }

  sendQuestionnaire(payload: {
    ownerId: string;
    title: string;
    templateId?: string | null;
    questions: any[];
    email: string;
    cc?: string;
    message?: string;
    inReplyTo?: string;
    originalSubject?: string;
  }): Observable<any> {
    return this.apiService.post(`${this.endpoint}/questionnaires/send`, {
      ownerType: "lead",
      ...payload,
    });
  }

  getQuestionnaires(
    leadId: string,
    ownerType: string = "lead",
  ): Observable<QuestionnaireInvite[]> {
    return this.apiService.get<QuestionnaireInvite[]>(
      `${this.endpoint}/questionnaires/list?ownerType=${ownerType}&ownerId=${leadId}`,
    );
  }

  getQuestionnaireDetail(
    leadId: string,
    inviteId: string,
  ): Observable<QuestionnaireInviteDetail> {
    return this.apiService.get<QuestionnaireInviteDetail>(
      `${this.endpoint}/questionnaires/${inviteId}?ownerType=lead&ownerId=${leadId}`,
    );
  }

  submitManualResponse(
    inviteId: string,
    answers: Record<string, any>,
  ): Observable<any> {
    return this.apiService.post(
      `${this.endpoint}/questionnaires/${inviteId}/manual-response`,
      { answers },
    );
  }

  getLeadActivityLog(leadId?: string): Observable<LeadActivityLog[]> {
    return this.apiService.get<LeadActivityLog[]>(
      `${this.endpoint}/lead/${leadId}/activity-log`,
    );
  }

  search(
    q: SearchQuery,
    pageToken?: string | null,
  ): Observable<SearchResponse> {
    return this.apiService.post<SearchResponse>(
      `${this.leadDiscoveryEndpoint}/search`,
      {
        category: q.category,
        area: q.area,
        ...(pageToken && { pageToken }),
      },
    );
  }

  enrich(placeId: string): Observable<EnrichResponse> {
    return this.apiService.post<EnrichResponse>(
      `${this.leadDiscoveryEndpoint}/enrich`,
      {
        placeId,
      },
    );
  }
}
