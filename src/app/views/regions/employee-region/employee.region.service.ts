import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ApiService } from "../../../common/api.service";
import { Pagination } from "../../../model/company-service";
import {
  EmployeeRegion,
  EmployeeRegionResponse,
} from "../../../model/employee-region";

@Injectable({
  providedIn: "root",
})
export class EmployeeRegionService {
  private endPoint = "regions/employees";

  constructor(private apiService: ApiService) {}

  getEmployeesWithRegion(
    pagination: Pagination,
    search?: string
  ): Observable<EmployeeRegionResponse> {
    let url = `${this.endPoint}/get?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    if (search) {
      url = `${url}&search=${search}`;
    }
    return this.apiService.get<EmployeeRegionResponse>(url);
  }

  updateRegionForEmployee(
    region: EmployeeRegion
  ): Observable<{ region: EmployeeRegion }> {
    return this.apiService.post<{ region: EmployeeRegion }>(
      `${this.endPoint}/update`,
      {
        employeeId: region.employeeId,
        regionIds: region.regions?.map((reg) => reg.id),
      }
    );
  }
}
