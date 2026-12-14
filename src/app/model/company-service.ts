import { Company } from "./company";
import { Employee } from "./employe";
import { Schedule } from "./schedule";
import { Phase, Service, Status } from "./service";

export interface CompanyService {
  id?: string;
  serviceNumber?: string;
  name?: string;
  remarks?: string;
  service?: Service;
  companyId?: string;
  company?: Company;
  employee?: Employee;
  status?: Status;
  fromDate?: Date | null;
  toDate?: Date | null;
  startDate?: Date | null;
  endDate?: Date | null;
  timeSpend?: string;
  officialDeadline?: Date | null;
  categoryId?: string;
  hasDownloads?: Boolean;
  phaseId?: string;
  phase?: Phase;
  updatedAt?: Date | null;
  participants?: Employee[];
  invoiceRemarks?: string;
  invoiceStatus?: Boolean;
  invoiceNumber?: string;
  partnerAllocatedHours?: string;
  managerAllocatedHours?: string;
  staffAllocatedHours?: string;
  docmanCompanyId?: number; // Docman Company Id
  docmanBlueprintId?: number; // Docman Blueprint Id
  schedules?: Schedule[]; // Schedules for the service
  cancelled?: boolean; // Flag to indicate if the service is cancelled
  totalInvoicedAmount?: number | string; // Total Invoice Amount
  totalProposalAmount?: number | string; // Total Project Amount
  totalCreditNoteAmount?: number | string;
  totalPaidAmount?: number | string;
  daysUntilDeadline?: number;
  reviewer?: Employee;
}

export interface CompanyServiceRequest {
  id?: string;
  name?: string;
  serviceNumber?: string;
  remarks?: string;
  serviceId?: string;
  companyId?: string;
  employeeId?: string;
  statusId?: string;
  fromDate?: string | null;
  toDate?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  timeSpend?: string;
  officialDeadline?: string | null;
  categoryId?: string;
  hasDownloads?: Boolean;
  phaseId?: string;
  phaseName?: string;
  percentage?: number;
  participants?: string[];
  partnerAllocatedHours?: string;
  managerAllocatedHours?: string;
  staffAllocatedHours?: string;
  docmanCompanyId?: number; // Docman Company Id
  docmanBlueprintId?: number; // Docman Blueprint Id
  reviewerId?: string;
}

export function toCompanyServiceRequest(
  companyService: CompanyService,
): CompanyServiceRequest {
  return {
    name: companyService.name,
    serviceNumber: companyService.serviceNumber,
    remarks: companyService.remarks,
    serviceId: companyService.service?.id,
    companyId: companyService.companyId,
    employeeId: companyService.employee?.id,
    statusId: companyService.status?.id,
    fromDate: setTo1pmLocalTime(companyService.fromDate),
    toDate: setTo1pmLocalTime(companyService.toDate),
    startDate: setTo1pmLocalTime(companyService.startDate),
    endDate: setTo1pmLocalTime(companyService.endDate),
    timeSpend: companyService.timeSpend,
    officialDeadline: setTo1pmLocalTime(companyService.officialDeadline),
    categoryId: companyService.categoryId,
    hasDownloads: companyService.hasDownloads,
    phaseId: companyService.phaseId,
    participants:
      companyService?.participants?.map((employee: any) => employee.id) ?? [],
    partnerAllocatedHours: companyService.partnerAllocatedHours,
    managerAllocatedHours: companyService.managerAllocatedHours,
    staffAllocatedHours: companyService.staffAllocatedHours,
    docmanCompanyId: companyService.docmanCompanyId, // Docman Company Id
    docmanBlueprintId: companyService.service?.docmanBlueprintId, // Docman Blueprint Id
    reviewerId: companyService.reviewer?.id,
  };
}

export interface CompanyServiceResponse {
  data?: CompanyService[];
  pagination?: Pagination;
}

export interface Pagination {
  totalRecords?: number;
  totalPages?: number;
  currentPage?: number;
  pageSize?: number;
}

export const setTo1pmLocalTime = (date?: Date | null) => {
  if (date) {
    // Ensure we are working with a Date object
    const newDate = new Date(date);

    // Set the time to 1 PM (13:00:00) local time
    newDate.setHours(13, 0, 0, 0); // Set to 1:00 PM local time

    // Manually format the date to ISO string without converting to UTC
    const year = newDate.getFullYear();
    const month = String(newDate.getMonth() + 1).padStart(2, "0"); // Months are 0-indexed, so add 1
    const day = String(newDate.getDate()).padStart(2, "0");
    const hours = String(newDate.getHours()).padStart(2, "0");
    const minutes = String(newDate.getMinutes()).padStart(2, "0");
    const seconds = String(newDate.getSeconds()).padStart(2, "0");
    const milliseconds = String(newDate.getMilliseconds()).padStart(3, "0");

    // Return the date in ISO-like format but without converting to UTC
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${milliseconds}`;
  }
  return null;
};
