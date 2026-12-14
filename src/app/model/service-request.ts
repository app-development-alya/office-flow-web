import {
  CompanyServiceRequest,
  Pagination,
  setTo1pmLocalTime,
} from "./company-service";
import { Employee } from "./employe";

export interface ServiceRequest {
  id?: string;
  serviceId?: string;
  categoryId?: string;
  companyId?: string;
  companyName?: string;
  userId?: string;
  userFirstName?: string;
  userLastName?: string;
  status?: string;
  fromDate?: Date | null;
  toDate?: Date | null;
  serviceName?: string;
  remarks?: string;
  createdAt?: string;
  employee?: Employee;
}

export interface ServiceRequestResponse {
  data?: ServiceRequest[];
  pagination?: Pagination;
}

export function toServiceRequestBody(
  companyService: ServiceRequest
): CompanyServiceRequest {
  return {
    remarks: companyService.remarks,
    serviceId: companyService.serviceId,
    categoryId: companyService.categoryId,
    companyId: companyService.companyId,
    employeeId: companyService.employee?.id,
    fromDate: setTo1pmLocalTime(companyService.fromDate),
    toDate: setTo1pmLocalTime(companyService.toDate),
  };
}
