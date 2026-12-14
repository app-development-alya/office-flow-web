import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { Service } from "../../model/service";
import { ServiceCategory } from "../../model/service-category";
import { ApiService } from "../../common/api.service";

@Injectable({
  providedIn: "root",
})
export class ServiceManager {
  private serviceUrl = "services";
  private serviceCategoryUrl = "services/categories";

  constructor(private apiService: ApiService) {}

  getCategories(): Observable<ServiceCategory[]> {
    return this.apiService.get<ServiceCategory[]>(this.serviceCategoryUrl);
  }

  getServices(categoryId: string): Observable<Service[]> {
    return this.apiService.get<Service[]>(`${this.serviceUrl}/${categoryId}`);
  }

  addService(service: Service): Observable<{ service: Service }> {
    return this.apiService.post<{ service: Service }>(this.serviceUrl, service);
  }

  updateService(service: Service): Observable<{ service: Service }> {
    return this.apiService.put<{ service: Service }>(
      `${this.serviceUrl}/${service.id}`,
      service
    );
  }

  deleteService(serviceId: string): Observable<void> {
    return this.apiService.delete<void>(`${this.serviceUrl}/${serviceId}`);
  }
}
