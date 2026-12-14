import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import {
  CompanyEmployeeResponse,
  Employee,
  EmployeeAvailabilityResponse,
  EmployeeCompliance,
  EmployeeComplianceResponse,
  EmployeeResponse,
  toEmployeeRequest,
} from "../../model/employe";
import { ApiService } from "../../common/api.service";
import { Pagination, setTo1pmLocalTime } from "../../model/company-service";
import {
  ResignationRequest,
  ResignationResponse,
} from "../../model/resignation";
import { HttpParams } from "@angular/common/http";

@Injectable({
  providedIn: "root",
})
export class EmployeeService {
  private endPoint = "employees";
  private complianceEndpoint = "employee-compliance";
  private resignationEndpoint = "resignations";
  private statusEndpoint = "employee-status";

  constructor(private apiService: ApiService) {}

  getAllEmployees(): Observable<EmployeeResponse> {
    let url = `${this.endPoint}?page=1&pageSize=99999`;
    return this.apiService.get<EmployeeResponse>(url);
  }

  getEmployees(
    pagination: Pagination,
    search?: string,
    hideResigned?: boolean,
  ): Observable<EmployeeResponse> {
    let url = `${this.endPoint}?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    if (search) {
      url = `${url}&search=${search}`;
    }
    if (hideResigned) {
      url = `${url}&hideResigned=false`;
    }
    return this.apiService.get<EmployeeResponse>(url);
  }

  addEmployee(employee: Employee): Observable<{ employee: Employee }> {
    return this.apiService.post<{ employee: Employee }>(
      this.endPoint,
      toEmployeeRequest(employee),
    );
  }

  updateEmployee(employee: Employee): Observable<Employee> {
    return this.apiService.put<Employee>(
      `${this.endPoint}/${employee.id}`,
      toEmployeeRequest(employee),
    );
  }

  deleteEmployee(id: string): Observable<Employee> {
    return this.apiService.delete<Employee>(`${this.endPoint}/${id}`);
  }

  getAllEmployeesBasedOnRegion(
    regionId: number | null,
  ): Observable<EmployeeResponse> {
    let regionIds: number[] = [];
    if (regionId) {
      regionIds.push(regionId);
    }
    let url = `${this.endPoint}/region?page=1&pageSize=99999`;
    return this.apiService.post<EmployeeResponse>(url, { regionIds });
  }

  getAllEmployeesForAdminWithoutRestriction(): Observable<EmployeeResponse> {
    let url = `${this.endPoint}/all/admin`;
    return this.apiService.get<EmployeeResponse>(url);
  }

  getAllEmployeesComplianceBasedOnRegion(
    regionId: number | null,
  ): Observable<EmployeeComplianceResponse> {
    let regionIds: number[] = [];
    if (regionId) {
      regionIds.push(regionId);
    }
    let url = `${this.complianceEndpoint}/region?page=1&pageSize=99999`;
    return this.apiService.post<EmployeeComplianceResponse>(url, { regionIds });
  }

  getEmployeesCompliance(
    pagination: Pagination,
    search?: string,
    hideResigned?: boolean,
  ): Observable<EmployeeComplianceResponse> {
    let url = `${this.complianceEndpoint}?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    if (search) {
      url = `${url}&search=${search}`;
    }
    if (hideResigned) {
      url = `${url}&hideResigned=false`;
    }
    return this.apiService.get<EmployeeComplianceResponse>(url);
  }

  updateEmployeeCompliance(
    employeeCompliance: EmployeeCompliance,
  ): Observable<EmployeeCompliance> {
    return this.apiService.post<EmployeeCompliance>(
      `${this.complianceEndpoint}/${employeeCompliance.employee?.id}`,
      employeeCompliance.compliance,
    );
  }

  getComplianceOfEmployee(
    employeeId?: string | null,
  ): Observable<EmployeeComplianceResponse> {
    let url = `${this.complianceEndpoint}/getCompliance/${employeeId}`;
    return this.apiService.get<EmployeeComplianceResponse>(url);
  }

  getEmployeesBasedOnRole(roles: string[]): Observable<EmployeeResponse> {
    let url = `${this.endPoint}/get-employees-by-roles?page=1&pageSize=99999`;
    return this.apiService.post<EmployeeResponse>(url, { roles });
  }

  getEmployeesBasedOnCompanies(
    pagination: Pagination,
    search?: string,
  ): Observable<CompanyEmployeeResponse> {
    let url = `${this.endPoint}/get-employees-by-companies?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    if (search) {
      url = `${url}&search=${search}`;
    }
    return this.apiService.post<CompanyEmployeeResponse>(url, {});
  }

  createResignation(resignationRequest: ResignationRequest) {
    let url = `${this.resignationEndpoint}`;
    const formData = new FormData();

    if (resignationRequest.file) {
      formData.append("file", resignationRequest.file);
    }

    formData.append("resignationDate", `${resignationRequest.resignationDate}`);
    formData.append("lastWorkingDate", `${resignationRequest.lastWorkingDate}`);
    formData.append("reason", `${resignationRequest.reason}`);
    formData.append("notes", `${resignationRequest.notes}`);
    formData.append("employeeId", `${resignationRequest.employeeId}`);

    return this.apiService.upload<ResignationResponse>(url, formData);
  }

  editResignation(resignationRequest: ResignationRequest) {
    let url = `${this.resignationEndpoint}/edit/${resignationRequest.id}`;

    const formData = new FormData();

    if (resignationRequest.file) {
      formData.append("file", resignationRequest.file);
    }

    formData.append("resignationDate", `${resignationRequest.resignationDate}`);
    formData.append("lastWorkingDate", `${resignationRequest.lastWorkingDate}`);
    formData.append("reason", `${resignationRequest.reason}`);
    formData.append("notes", `${resignationRequest.notes}`);
    formData.append("employeeId", `${resignationRequest.employeeId}`);

    return this.apiService.upload<ResignationResponse>(url, formData);
  }

  fetchDocumentUrlForResignation(
    id?: number | string,
  ): Observable<{ url: string }> {
    return this.apiService.post<{ url: string }>(
      `${this.resignationEndpoint}/document/download`,
      {
        id,
      },
    );
  }

  deleteResignation(id?: string | number): Observable<ResignationResponse> {
    let url = `${this.resignationEndpoint}/${id}`;
    return this.apiService.delete<ResignationResponse>(url);
  }

  getResignations(regionId?: string | number): Observable<ResignationResponse> {
    let url = `${this.resignationEndpoint}/get-all`;

    const params: string[] = [];
    if (regionId) {
      params.push(`regionId=${regionId}`);
    }

    if (params.length) {
      url += `?${params.join("&")}`;
    }
    return this.apiService.get<ResignationResponse>(url);
  }

  getResignationOfEmployee(): Observable<ResignationResponse> {
    let url = `${this.resignationEndpoint}/get-employee-resignation`;
    return this.apiService.get<ResignationResponse>(url);
  }

  isOnNoticePeriod(): Observable<{ inNoticePeriod: boolean }> {
    let url = `${this.resignationEndpoint}/employee/check-notice-period`;
    return this.apiService.get<{ inNoticePeriod: boolean }>(url);
  }

  updateResignationStatus(
    status: string,
    id?: string | number,
  ): Observable<ResignationResponse> {
    let url = `${this.resignationEndpoint}/approve-reject`;
    return this.apiService.post<ResignationResponse>(url, { status, id });
  }

  getBirthDays(): Observable<EmployeeResponse> {
    let url = `${this.endPoint}/birthdays/upcoming`;
    return this.apiService.get<EmployeeResponse>(url, {});
  }

  updateAccountManagersForCompany(
    employeeIds: string[],
    companyId?: string,
  ): Observable<CompanyEmployeeResponse> {
    let url = `${this.endPoint}/add-or-remove-account-managers`;
    return this.apiService.post<CompanyEmployeeResponse>(url, {
      employeeIds,
      companyId,
    });
  }

  updateEmployeeStatus(status: "available" | "occupied"): Observable<any> {
    return this.apiService.post<any>(`${this.statusEndpoint}/update`, {
      status,
    });
  }

  getCurrentEmployeeStatuses(): Observable<any> {
    return this.apiService.get<any>(`${this.statusEndpoint}/current`);
  }

  getEmployeeStatusHistory(
    startDate: string,
    endDate: string,
  ): Observable<any> {
    return this.apiService.post<any>(`${this.statusEndpoint}/history`, {
      startDate,
      endDate,
    });
  }

  getAvailableEmployees(
    regionId?: string | number,
  ): Observable<EmployeeResponse> {
    return this.apiService.post<any>(`${this.statusEndpoint}/available`, {
      regionId,
    });
  }

  getEmployeeAvailabilityHistory(
    regionId?: string | number,
    date?: Date,
  ): Observable<EmployeeAvailabilityResponse> {
    return this.apiService.post<any>(`${this.statusEndpoint}/history`, {
      regionId,
      date: setTo1pmLocalTime(date),
    });
  }

  updateEmployeeStatusLog(
    id?: string | number,
    startTime?: Date,
    endTime?: Date,
  ): Observable<any> {
    return this.apiService.put<any>(`${this.statusEndpoint}/${id}`, {
      startTime: startTime?.toISOString(),
      endTime: endTime?.toISOString(),
    });
  }

  deleteEmployeeStatusLog(id?: string | number): Observable<any> {
    return this.apiService.delete<any>(`${this.statusEndpoint}/${id}`);
  }

  getEmployeeEmails(): Observable<{ data: string[] }> {
    let url = `${this.endPoint}/list/emails`;
    return this.apiService.get<{ data: string[] }>(url);
  }

  getEmployeesBankDetails(
    pagination: Pagination,
    search?: string,
    hideResigned?: boolean,
  ): Observable<any> {
    let url = `${this.complianceEndpoint}/employee-bank-details?page=${pagination.currentPage ?? 1}&pageSize=${pagination.pageSize ?? 10}`;
    if (search) {
      url = `${url}&search=${search}`;
    }
    if (hideResigned) {
      url = `${url}&hideResigned=false`;
    }
    return this.apiService.get<any>(url);
  }

  getBankDetailsOfEmployee(employeeId?: string): Observable<any> {
    return this.apiService.get<any>(
      `${this.complianceEndpoint}/getBankDetails/${employeeId}`,
    );
  }

  updateEmployeeBankDetails(
    employeeId?: string,
    bankDetails: any = {},
  ): Observable<any> {
    return this.apiService.post<any>(
      `${this.complianceEndpoint}/employee-bank-details/${employeeId}`,
      bankDetails,
    );
  }

  deleteEmployeeBankDetails(employeeId?: string): Observable<any> {
    return this.apiService.delete<any>(
      `${this.complianceEndpoint}/employee-bank-details/${employeeId}`,
    );
  }

  getAllEmployeeById(employeeId: string): Observable<Employee> {
    let url = `${this.endPoint}/${employeeId}`;
    return this.apiService.get<Employee>(url);
  }
}
