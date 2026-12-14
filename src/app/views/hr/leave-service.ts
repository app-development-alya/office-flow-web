import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import {
  Company,
  CompanyResponse,
  toCompanyRequest,
} from "../../model/company";
import { ApiService } from "../../common/api.service";
import { Pagination } from "../../model/company-service";
import { LeaveType, LeaveTypeResponse } from "../../model/leave-type";
import { LeaveFilterRequest } from "../../model/leave-filter-request";
import {
  LeaveRequest,
  LeaveResponse,
  LeaveSummaryResponse,
} from "../../model/leave";
import { LeaveActivityLog } from "../../../app/model/leave-log";

@Injectable({
  providedIn: "root",
})
export class LeaveService {
  private endpoint = "leaves/employees";
  private leaveTypeEndpoint = "leaves/types";

  constructor(private apiService: ApiService) {}

  getLeaveTypes(): Observable<LeaveType[]> {
    let url = `${this.leaveTypeEndpoint}`;
    return this.apiService.get<LeaveType[]>(url);
  }

  addLeaveType(leaveType: LeaveType): Observable<{ company: LeaveType }> {
    return this.apiService.post<{ company: LeaveType }>(
      this.leaveTypeEndpoint,
      leaveType
    );
  }

  updateLeaveType(leaveType: LeaveType): Observable<LeaveType> {
    return this.apiService.put<LeaveType>(
      `${this.leaveTypeEndpoint}/${leaveType.id}`,
      leaveType
    );
  }

  deleteLeaveType(id: string): Observable<string> {
    return this.apiService.delete<string>(`${this.leaveTypeEndpoint}/${id}`);
  }

  addLeave(request: LeaveRequest) {
    const formData = new FormData();

    if (request.file) {
      formData.append("file", request.file);
    }

    formData.append("startDate", request.startDate ?? "");
    formData.append("endDate", request.endDate ?? "");
    formData.append("leaveTypeId", `${request.leaveTypeId}`);
    formData.append("numberOfDays", `${request.numberOfDays}`);
    formData.append("reason", `${request.reason}`); // Use JSON.stringify for details
    formData.append("employeeId", `${request.employeeId}`);

    return this.apiService.upload<{ company: LeaveType }>(
      this.endpoint,
      formData
    );
  }

  editLeave(request: LeaveRequest) {
    const formData = new FormData();

    if (request.file) {
      formData.append("file", request.file);
    }

    formData.append("startDate", request.startDate ?? "");
    formData.append("endDate", request.endDate ?? "");
    formData.append("leaveTypeId", `${request.leaveTypeId}`);
    formData.append("numberOfDays", `${request.numberOfDays}`);
    formData.append("reason", `${request.reason}`); // Use JSON.stringify for details
    formData.append("employeeId", `${request.employeeId}`);

    return this.apiService.upload<{ company: LeaveType }>(
      `${this.endpoint}/edit/${request.id}`,
      formData
    );
  }

  deleteLeave(id: string | number) {
    return this.apiService.delete<LeaveResponse>(`${this.endpoint}/${id}`);
  }

  getLeavesOfEmployee(filter: LeaveFilterRequest): Observable<LeaveResponse> {
    return this.apiService.post<LeaveResponse>(
      `${this.endpoint}/${filter.employeeId}`,
      filter
    );
  }

  getLeavesOfEmployees(filter: LeaveFilterRequest): Observable<LeaveResponse> {
    return this.apiService.post<LeaveResponse>(
      `${this.endpoint}-overview`,
      filter
    );
  }

  getLeaveSummaryOfEmployee(
    filter: LeaveFilterRequest
  ): Observable<LeaveSummaryResponse> {
    return this.apiService.post<LeaveSummaryResponse>(
      `${this.endpoint}/summary/${filter.employeeId}`,
      filter
    );
  }

  getLeaveRequests(filter: LeaveFilterRequest): Observable<LeaveResponse> {
    return this.apiService.post<LeaveResponse>(
      `${this.endpoint}/requests/pending`,
      filter
    );
  }

  updateLeaveStatus(id?: number, status?: number): Observable<LeaveResponse> {
    return this.apiService.put<LeaveResponse>(
      `${this.endpoint}/update-leave-status/${id}`,
      { status }
    );
  }

  fetchDocumentUrl(id?: number | string): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.endpoint}/document/download`,
      {
        id,
      }
    );
  }

  getLeaveActivityLog(
    leaveId?: string | number
  ): Observable<LeaveActivityLog[]> {
    return this.apiService.get<LeaveActivityLog[]>(
      `${this.endpoint}/activity-log/${leaveId}`
    );
  }
}
