import { Pagination, setTo1pmLocalTime } from "./company-service";
import { Consultancy } from "./consultancy";
import { DocmanClient } from "./docman";
import { Employee } from "./employe";
import { KYC } from "./kyc";
import { Region } from "./region";

export interface Company {
  id?: string;
  name: string;
  address?: string;
  email?: string;
  phoneNumber?: string;
  contactPerson?: string;
  regions?: Region[];
  trnNumber?: string;
  consultancy?: Consultancy[];
  documents?: KYC[];
  legalType?: string;
  tradingName?: string;
  incorporationDate?: Date | null;
  incorporationPlace?: string;
  registrationAuthority?: string;
  licenseNumber?: string;
  registeredAddress?: string;
  businessAddress?: string;
  industryType?: string;
  natureOfBusiness?: string;
  kyc?: string;
  docmanClient?: DocmanClient; // Docman Client Info
  docmanClientId?: number; // Docman Client Id
  docmanCompanyId?: number; // Docman Company Id
  source?: string;
  referredBy?: string;
  financialYearStartDate?: Date | null;
  financialYearEndDate?: Date | null;
  contactPersonNationality?: string;
  employees?: Employee[];
  accountManagers?: Employee[];
}

export interface CompanyResponse {
  data?: Company[];
  pagination?: Pagination;
}

export interface CompanyRequest {
  id?: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
  contactPerson?: string;
  regionIds?: string[];
  trnNumber?: string;

  legalType?: string;
  tradingName?: string;
  incorporationDate?: string | null;
  incorporationPlace?: string;
  registrationAuthority?: string;
  licenseNumber?: string;
  registeredAddress?: string;
  businessAddress?: string;
  industryType?: string;
  natureOfBusiness?: string;
  docmanClientId?: number; // Docman Client Id
  financialYearStartDate?: string | null;
  financialYearEndDate?: string | null;
  contactPersonNationality?: string;
}

export function toCompanyRequest(company: Company): CompanyRequest {
  return {
    id: company.id,
    name: company.name,
    email: company.email,
    phoneNumber: company.phoneNumber,
    address: company.address,
    contactPerson: company.contactPerson,
    regionIds: company.regions?.map((region: any) => region.id) ?? [],
    trnNumber: company.trnNumber,
    legalType: company.legalType,
    tradingName: company.tradingName,
    incorporationDate: setTo1pmLocalTime(company.incorporationDate),
    incorporationPlace: company.incorporationPlace,
    registrationAuthority: company.registrationAuthority,
    licenseNumber: company.licenseNumber,
    registeredAddress: company.registeredAddress,
    businessAddress: company.businessAddress,
    industryType: company.industryType,
    natureOfBusiness: company.natureOfBusiness,
    docmanClientId: company.docmanClientId, // Docman Client Id
    financialYearStartDate: setTo1pmLocalTime(company.financialYearStartDate),
    financialYearEndDate: setTo1pmLocalTime(company.financialYearEndDate),
    contactPersonNationality: company.contactPersonNationality,
  };
}

export interface CompanyDraft {
  draft: Partial<{
    name: string;
    tradingName: string;
    address: string;
    registeredAddress: string;
    businessAddress: string;
    email: string;
    phoneNumber: string;
    contactPerson: string;
    trnNumber: string;
    legalType: string;
    registrationAuthority: string;
    licenseNumber: string;
    incorporationDate: string; // YYYY-MM-DD
    incorporationPlace: string;
    industryType: string;
    natureOfBusiness: string;
    financialYearStartDate: string; // YYYY-MM-DD
    financialYearEndDate: string; // YYYY-MM-DD
  }>;
  missing: string[];
  warnings: string[];
  duplicate: { type: "company"; name: string } | null;
  documentType?: string;
  documentExpiry?: string;
}

export const DOC_TYPE_LABELS: Record<string, string> = {
  trade_licence: "Trade licence",
  certificate_of_incorporation: "Certificate of incorporation",
  vat_certificate: "VAT certificate",
  moa: "MOA",
  ejari: "Ejari",
  business_card: "Business card",
  email_or_chat: "Email or chat",
  id_document: "ID document",
  invoice_or_financial: "Invoice / financial document",
  other: "Other document",
};
