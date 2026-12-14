import { Pagination } from "./company-service";
import { Region } from "./region";
import { Resignation } from "./resignation";

export interface Employee {
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  designation?: string;
  regions?: Region[];
  resignation?: Resignation;
  imageUrl?: string;
  birthday?: string;
  status?: string;
  availableSince?: string;
  role?: string;
}

export interface EmployeeResponse {
  data?: Employee[];
  pagination?: Pagination;
}

export interface EmployeeRequest {
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  designation?: string;
  regionIds?: string[];
  birthday?: string;
  status?: string;
}

export function toEmployeeRequest(employe: Employee): EmployeeRequest {
  return {
    id: employe.id,
    firstName: employe.firstName,
    lastName: employe.lastName,
    email: employe.email,
    phoneNumber: employe.phoneNumber,
    designation: employe.designation,
    regionIds: employe.regions?.map((region: any) => region.id) ?? [],
    birthday: employe.birthday,
    status: employe.status,
  };
}

export interface EmployeeCompliance {
  employee?: Employee;
  compliance?: Compliance;
}

export interface Compliance {
  contractStartDate?: string;
  contractEndDate?: string;
  visaStartDate?: string;
  visaEndDate?: string;
  iloeStartDate?: string;
  iloeEndDate?: string;
  joiningDate?: string;
}

export interface EmployeeComplianceResponse {
  data?: EmployeeCompliance[];
  pagination?: Pagination;
}

export interface CompanyEmployeeResponse {
  data?: CompanyEmployee[];
  pagination?: Pagination;
}

export interface CompanyEmployee {
  companyId?: string;
  companyName?: string;
  employees?: Employee[];
  accountManagers?: Employee[];
}

export interface EmployeeAvailabilityResponse {
  data?: EmployeeAvailability[];
  pagination?: Pagination;
}

export interface Availability {
  id?: number | string;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  durationFormatted?: string;
}

export interface EmployeeAvailability {
  employee?: Employee;
  availabilityLogs?: Availability[];
}
