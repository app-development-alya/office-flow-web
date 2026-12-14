import { Pagination } from "./company-service";
import { Region, RegionResponse } from "../model/region";

export interface EmployeeRegion {
  employeeId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  designation?: string;
  regions?: Region[];
}

export interface EmployeeRegionResponse {
  data?: EmployeeRegion[];
  pagination?: Pagination;
}
