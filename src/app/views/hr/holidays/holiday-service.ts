import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { HolidayRequest, HolidayResponse } from "../../../model/holiday";
import { ApiService } from "../../../common/api.service";
import { HolidayFilterRequest } from "../../../model/holiday-filter-request";
import { ScheduleFilterRequest } from "src/app/model/schedule-filter-request";

@Injectable({
  providedIn: "root",
})
export class HolidayService {
  private endpoint = "holiday";

  constructor(private apiService: ApiService) {}

  addHoliday(holiday: HolidayRequest) {
    return this.apiService.post<string>(`${this.endpoint}/create`, holiday);
  }

  editHoliday(holiday: HolidayRequest) {
    return this.apiService.put<string>(`${this.endpoint}/edit`, holiday);
  }

  deleteHoliday(id: string | number) {
    return this.apiService.delete<string>(`${this.endpoint}/delete/${id}`);
  }

  getHolidays(
    filter: HolidayFilterRequest | ScheduleFilterRequest
  ): Observable<HolidayResponse> {
    return this.apiService.post<HolidayResponse>(
      `${this.endpoint}/get`,
      filter
    );
  }
}
