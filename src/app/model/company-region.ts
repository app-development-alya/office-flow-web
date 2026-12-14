import { Pagination } from "./company-service";
import { Region } from "../model/region";

export interface CompanyRegion {
  companyId?: string;
  name?: string;
  email?: string;
  regions?: Region[];
}

export interface CompanyRegionResponse {
  data?: CompanyRegion[];
  pagination?: Pagination;
}
