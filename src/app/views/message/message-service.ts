import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ApiService } from "../../common/api.service";

import { MessageResponse } from "../../model/message-response";
import { MessageUserResponse } from "../../model/message-user";

@Injectable({
  providedIn: "root",
})
export class MessageService {
  private endPoint = "messages";

  constructor(private apiService: ApiService) {}

  getMessages(
    otherUserId?: string,
    page: number = 1,
    pageSize: number = 10
  ): Observable<MessageResponse> {
    return this.apiService.post<MessageResponse>(
      `${this.endPoint}/fetch-messages`,
      {
        otherUserId,
        page,
        pageSize,
      }
    );
  }

  sendMessage(receiverId?: string, message?: string) {
    return this.apiService.post<string>(`${this.endPoint}/send`, {
      receiverId,
      message,
    });
  }

  getUnReadCount() {
    return this.apiService.get<number>(`${this.endPoint}/unread-count`, {});
  }

  getEmployees() {
    return this.apiService.get<MessageUserResponse>(
      `${this.endPoint}/employees`,
      {}
    );
  }
}
