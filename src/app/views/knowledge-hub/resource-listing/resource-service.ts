import { Injectable } from "@angular/core";
import { HttpClient, HttpEvent } from "@angular/common/http";
import { Observable } from "rxjs";
import { ApiService } from "../../../common/api.service";
import {
  Resource,
  ResourceCategory,
  ResourceResponse,
  ResourceSubCategory,
} from "../../../model/resource";

@Injectable({
  providedIn: "root",
})
export class ResourceManager {
  private resourceUrl = "resources";

  constructor(private apiService: ApiService) {}

  addResourceCategory(
    resourceCategory: ResourceCategory
  ): Observable<{ resourceCategory: ResourceCategory }> {
    return this.apiService.post<{ resourceCategory: ResourceCategory }>(
      `${this.resourceUrl}/category`,
      resourceCategory
    );
  }

  addResourceSubCategory(
    resourceSubCategory: ResourceSubCategory
  ): Observable<{ resourceSubCategory: ResourceSubCategory }> {
    return this.apiService.post<{ resourceSubCategory: ResourceSubCategory }>(
      `${this.resourceUrl}/subCategory`,
      resourceSubCategory
    );
  }

  deleteResourceCategory(
    resourceCategoryId: string | number
  ): Observable<void> {
    return this.apiService.delete<void>(
      `${this.resourceUrl}/category/${resourceCategoryId}`
    );
  }

  deleteResourceSubCategory(
    resourceSubCategoryId: string | number
  ): Observable<void> {
    return this.apiService.delete<void>(
      `${this.resourceUrl}/subCategory/${resourceSubCategoryId}`
    );
  }

  getResourcesCategory(): Observable<ResourceCategory[]> {
    let url = `${this.resourceUrl}/category`;
    return this.apiService.get<Resource[]>(url);
  }

  getResourcesSubCategory(
    categoryId: string | number
  ): Observable<ResourceSubCategory[]> {
    let url = `${this.resourceUrl}/subCategory`;
    if (categoryId) {
      url = `${url}?categoryId=${encodeURIComponent(categoryId)}`;
    }

    return this.apiService.get<ResourceSubCategory[]>(url);
  }

  addResource(resource: Resource): Observable<HttpEvent<any>> {
    const formData = new FormData();

    if (resource.file) {
      formData.append("file", resource.file);
    }
    formData.append("extension", resource.extension ?? "");
    formData.append("categoryId", `${resource.categoryId}`);
    formData.append("subCategoryId", `${resource.subCategoryId}`);
    formData.append("description", resource.description ?? "");

    return this.apiService.upload<any>(`${this.resourceUrl}/upload`, formData);
  }

  deleteResource(id?: number | string): Observable<string> {
    return this.apiService.delete<string>(`${this.resourceUrl}/${id}`);
  }

  getResources(
    categoryId: string | number,
    searchTerm?: string
  ): Observable<ResourceResponse[]> {
    let url = `${this.resourceUrl}/getAll`;
    if (searchTerm) {
      url = `${url}?search=${searchTerm}`;
    }
    if (categoryId) {
      url = `${url}?categoryId=${encodeURIComponent(categoryId)}`;
    }
    return this.apiService.get<ResourceResponse[]>(url);
  }

  downloadResource(
    resource?: Resource
  ): Observable<{ url: string; publicUrl: string }> {
    return this.apiService.post<{ url: string; publicUrl: string }>(
      `${this.resourceUrl}/download`,
      { id: resource?.id, categoryId: resource?.categoryId }
    );
  }
}
