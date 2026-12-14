import { Injectable } from "@angular/core";
import { ApiService } from "../../common/api.service";
import { Observable } from "rxjs";
import { User, UsersResponse } from "../../model/user";
import { Pagination } from "../../model/company-service";

@Injectable({
  providedIn: "root",
})
export class UserService {
  endpoint = "user-company/users";

  constructor(private apiService: ApiService) {}

  getUsers(
    pagination: Pagination,
    search?: string,
    roles?: String[]
  ): Observable<UsersResponse> {
    let url = `${this.endpoint}?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    if (search) {
      url = `${url}&search=${search}`;
    }
    return this.apiService.post<UsersResponse>(url, { roles });
  }

  getInternalUsers(
    pagination: Pagination,
    search?: string,
    roles?: String[]
  ): Observable<UsersResponse> {
    let url = `${this.endpoint}/internal?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    if (search) {
      url = `${url}&search=${search}`;
    }
    return this.apiService.post<UsersResponse>(url, { roles });
  }

  getExternalUsers(
    pagination: Pagination,
    search?: string,
    roles?: String[]
  ): Observable<UsersResponse> {
    let url = `${this.endpoint}/external?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    if (search) {
      url = `${url}&search=${search}`;
    }
    return this.apiService.post<UsersResponse>(url, { roles });
  }

  updateUser(user: User): Observable<User> {
    let role = user.role;
    let companies = user.companies;

    return this.apiService.put<User>(`${this.endpoint}/${user.id}`, {
      role,
      companies,
      consultancyId: user.consultancyId,
    });
  }

  updateConsultancyUser(user: User): Observable<User> {
    let role = user.role;
    return this.apiService.post<User>(`${this.endpoint}/external/update-user`, {
      role,
      consultancyId: user.consultancyId,
      userId: user.id,
    });
  }

  deleteUser(id: string): Observable<User> {
    return this.apiService.delete<User>(`${this.endpoint}/${id}`);
  }
}
