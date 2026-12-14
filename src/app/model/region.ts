import { Pagination } from "./company-service";

export interface Region {
  id?: number;
  name?: string;
}

export interface RegionResponse {
  data?: Region[];
  pagination?: Pagination;
}
