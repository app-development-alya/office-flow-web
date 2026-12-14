import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ApiService } from "../../../common/api.service";
import { Pagination } from "../../../model/company-service";
import {
  CompanyRegion,
  CompanyRegionResponse,
} from "../../../model/company-region";

@Injectable({
  providedIn: "root",
})
export class CompanyRegionService {
  private endPoint = "regions/companies";

  constructor(private apiService: ApiService) {}

  getCompaniesWithRegion(
    pagination: Pagination,
    search?: string,
    regionId?: string | number
  ): Observable<CompanyRegionResponse> {
    let url = `${this.endPoint}/get?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    if (search) {
      url = `${url}&search=${search}`;
    }
    if (regionId) {
      url = `${url}&regionId=${regionId}`;
    }
    return this.apiService.get<CompanyRegionResponse>(url);
  }

  updateRegionForCompany(
    region: CompanyRegion
  ): Observable<{ region: CompanyRegion }> {
    return this.apiService.post<{ region: CompanyRegion }>(
      `${this.endPoint}/update`,
      {
        companyId: region.companyId,
        regionIds: region.regions?.map((reg) => reg.id),
      }
    );
  }
}
