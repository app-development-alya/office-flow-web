import { Injectable } from '@angular/core';
import DocmanFolder, { DocmanBluePrint, DocmanClient, DocmanCompany, DocmanFolderGroup, DocmanUser, MagicLink, ServiceResponse } from '../../model/docman';
import { Observable } from 'rxjs';
import { ApiService } from '../../common/api.service';
import { CompanyService, Pagination } from '../../model/company-service';
import { Company, CompanyResponse } from '../../model/company';
import { Service } from '../../model/service';
import { HttpResponse } from '@angular/common/http';
import { User, UsersResponse } from '../../model/user';

@Injectable({
  providedIn: 'root'
})
export class DocmanService {
  private endPoint = "docman-sync";
  private categoryUrl = "categories";
  private servicesSyncUrl = "syncServices";
  private companyUrl = "company";
  private serviceUrl = "service";
  private userUrl = "user";
  private userSyncUrl = "syncUsers";


  constructor(private apiService: ApiService) { }

  getAllDocmanClients(): Observable<DocmanClient[]> {
    let url = `${this.endPoint}/clients`;
    return this.apiService.get<DocmanClient[]>(url);
  }

  getDocmanCategories(): Observable<any[]> {
    return this.apiService.get<any[]>(`${this.endPoint}/${this.categoryUrl}`);
  }

  getAllIntegratedCompanies(pagination: Pagination): Observable<CompanyResponse> {
    let url = `${this.endPoint}?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    return this.apiService.get<CompanyResponse>(url);
  }

  getAllIntegratedUsers(pagination: Pagination): Observable<UsersResponse> {
    let url = `${this.endPoint}/${this.userSyncUrl}?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    return this.apiService.get<UsersResponse>(url);
  }

  getAllIntegratedServices(pagination: Pagination): Observable<ServiceResponse> {
    let url = `${this.endPoint}/${this.servicesSyncUrl}?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    return this.apiService.get<ServiceResponse>(url);
  }

  getAllCompanies(pagination: Pagination, searchText: string): Observable<CompanyResponse> {
    let url = `${this.endPoint}/companies?page=${pagination.currentPage}&pageSize=${pagination.pageSize}&search=${encodeURIComponent(searchText || '')}`;
    return this.apiService.get<CompanyResponse>(url);
  }

  getAllUsers(pagination: Pagination, searchText: string): Observable<UsersResponse> {
    let url = `${this.endPoint}/users?page=${pagination.currentPage}&pageSize=${pagination.pageSize}&search=${encodeURIComponent(searchText || '')}`;
    return this.apiService.get<UsersResponse>(url);
  }

  getAllServices(pagination: Pagination, searchText: string): Observable<ServiceResponse> {
    let url = `${this.endPoint}/services?page=${pagination.currentPage}&pageSize=${pagination.pageSize}&search=${encodeURIComponent(searchText || '')}`;
    return this.apiService.get<ServiceResponse>(url);
  }

  getDocmanCompanyData(companyUuid: string | null): Observable<DocmanCompany> {
    let url = `${this.endPoint}/docmanCompany/${companyUuid}`;
    return this.apiService.get<DocmanCompany>(url);
  }
  
  getDocmanBlueprintData(blueprintUuid: string | null): Observable<DocmanBluePrint> {
    let url = `${this.endPoint}/docmanBlueprint/${blueprintUuid}`;
    return this.apiService.get<DocmanBluePrint>(url);
  }

  connectACompany(company: Company): Observable<CompanyResponse> {
    let url = `${this.endPoint}/${this.companyUrl}/${company.id}`;
    return this.apiService.put<CompanyResponse>(url, {});
  }

  connectAService(service: Service): Observable<CompanyResponse> {
    let url = `${this.endPoint}/${this.serviceUrl}/${service.id}`;
    console.log("connecting", url)
    return this.apiService.put<CompanyResponse>(url, {});
  }

  connectAUser(userId: string): Observable<User> {
    let url = `${this.endPoint}/${this.userUrl}/${userId}`;
    return this.apiService.put<User>(url, {});
  }

  getAFolderGroup(uuid?: string): Observable<DocmanFolderGroup> {
    let url = `${this.endPoint}/getFolderGroup/${uuid}`;
    console.log(url)
    return this.apiService.get<DocmanFolderGroup>(url);
  }

  getMagicLink(id?: string, folderId?: string): Observable<MagicLink> {
    let url = `${this.endPoint}/magicLink/${id}?foldergroup_uuid=${folderId}`;
    return this.apiService.get<MagicLink>(url);
  }

}
