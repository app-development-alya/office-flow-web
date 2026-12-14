import { Pagination } from "./company-service";
import { Employee } from "./employe";

export interface Lead {
  id?: string;
  name: string;
  address?: string;
  email?: string;
  phoneNumber?: string;
  contactPerson?: string;
  isConverted?: string | number;
  source?: string;
  referredBy?: string;
  companyId?: string;
  employee?: Employee;
  registrationAuthority?: string;
  contactPersonNationality?: string;
}

export interface LeadResponse {
  data?: Lead[];
  pagination?: Pagination;
}

export interface LeadRequest {
  id?: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
  contactPerson?: string;
  source?: string;
  referredBy?: string;
  registrationAuthority?: string;
  contactPersonNationality?: string;
}

export function toLeadRequest(company: Lead): LeadRequest {
  return {
    id: company.id,
    name: company.name,
    email: company.email,
    phoneNumber: company.phoneNumber,
    address: company.address,
    contactPerson: company.contactPerson,
    source: company.source,
    referredBy: company.referredBy,
    registrationAuthority: company.registrationAuthority,
    contactPersonNationality: company.contactPersonNationality,
  };
}

export interface LeadDraft {
  draft: Partial<{
    name: string;
    address: string;
    email: string;
    phoneNumber: string;
    contactPerson: string;
    source: string;
    referredBy: string;
    registrationAuthority: string;
    contactPersonNationality: string;
  }>;
  missing: string[];
  warnings: string[];
  duplicate: { type: "company" | "lead"; name: string } | null;
}
