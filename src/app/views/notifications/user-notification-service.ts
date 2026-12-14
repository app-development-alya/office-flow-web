import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ApiService } from "../../common/api.service";
import {
  UserNotification,
  UserNotificationResponse,
} from "../../model/notification";

@Injectable({
  providedIn: "root",
})
export class UserNotificationService {
  private endPoint = "notifications";

  constructor(private apiService: ApiService) {}

  getAllUserNotifications(
    userId: string,
    page: number = 1,
    pageSize: number = 10
  ): Observable<UserNotificationResponse> {
    return this.apiService.get<UserNotificationResponse>(
      `${this.endPoint}/${userId}?page=${page}&pageSize=${pageSize}`
    );
  }

  getTopNotifications(userId: string): Observable<UserNotificationResponse> {
    return this.apiService.get<UserNotificationResponse>(
      `${this.endPoint}/${userId}/getTop5`
    );
  }

  updateNotificationStatus(notificationIds: number[], readStatus: number) {
    return this.apiService.post<string>(`${this.endPoint}/updateStatus`, {
      notificationIds,
      readStatus,
    });
  }

  getAllEmployeeNotifications(
    employeeEmails: string[],
    readStatus?: number,
    page: number = 1,
    pageSize: number = 10
  ): Observable<UserNotificationResponse> {
    return this.apiService.post<UserNotificationResponse>(
      `${this.endPoint}/getAll`,
      {
        employeeEmails,
        readStatus,
        page,
        pageSize,
      }
    );
  }

  sendMessageToEmployee(employeeIds: string[] = [], message?: string) {
    return this.apiService.post<string>(`${this.endPoint}/sendDM`, {
      employeeIds,
      message,
    });
  }
}
