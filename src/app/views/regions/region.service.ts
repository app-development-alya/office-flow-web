import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { Employee, EmployeeResponse } from "../../model/employe";
import { ApiService } from "../../common/api.service";
import { Pagination } from "../../model/company-service";
import { Region, RegionResponse } from "../../model/region";

@Injectable({
  providedIn: "root",
})
export class RegionService {
  private endPoint = "regions";

  constructor(private apiService: ApiService) {}

  getAllRegions(): Observable<RegionResponse> {
    let url = `${this.endPoint}?page=1&pageSize=99999`;
    return this.apiService.get<RegionResponse>(url);
  }

  getRegions(
    pagination: Pagination,
    search?: string
  ): Observable<RegionResponse> {
    let url = `${this.endPoint}?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    if (search) {
      url = `${url}&search=${search}`;
    }
    return this.apiService.get<RegionResponse>(url);
  }

  addRegion(name: string): Observable<{ region: Region }> {
    return this.apiService.post<{ region: Region }>(this.endPoint, { name });
  }

  updateRegion(region: Region): Observable<Region> {
    return this.apiService.put<Region>(`${this.endPoint}/${region.id}`, region);
  }

  deleteRegion(id: number): Observable<Region> {
    return this.apiService.delete<Region>(`${this.endPoint}/${id}`);
  }
}
