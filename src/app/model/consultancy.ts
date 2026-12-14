import { Company } from "./company";
import { Pagination } from "./company-service";

export interface Consultancy {
  id?: string;
  name: string;
  address?: string;
  email?: string;
  phoneNumber?: string;
  contactPerson?: string;
  trnNumber?: string;
  companies?: Company[];
}

export interface ConsultancyResponse {
  data?: Consultancy[];
  pagination?: Pagination;
}

export interface ConsultancyRequest {
  id?: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
  contactPerson?: string;
  companyIds?: string[];
  trnNumber?: string;
}

export function toConsultancyRequest(company: Consultancy): ConsultancyRequest {
  return {
    id: company.id,
    name: company.name,
    email: company.email,
    phoneNumber: company.phoneNumber,
    address: company.address,
    contactPerson: company.contactPerson,
    trnNumber: company.trnNumber,
    companyIds: company.companies?.map((company: any) => company.id) ?? [],
  };
}
