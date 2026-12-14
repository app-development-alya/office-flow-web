import { Pagination } from "./company-service";

export interface Holiday {
  id?: number;
  name?: string;
  numberOfDays?: number;
  startDate?: string;
  endDate?: string;
  description?: string;
}

export interface HolidayRequest {
  id?: number;
  startDate?: string;
  endDate?: string;
  name?: string;
  description?: string;
}

export interface HolidayResponse {
  data?: HolidaysResponse[];
  pagination?: Pagination;
}

export interface HolidaysResponse {
  date?: string;
  holidays?: Holiday[];
}
