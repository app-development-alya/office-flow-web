export interface ContactPerson {
  name?: string;
  email?: string;
  phone?: string;
  managerName?: string;
}

export interface PepStatus {
  shareholder?: boolean;
  director?: boolean;
  owner?: boolean;
  localSponsor?: boolean;
  keyManagement?: boolean;
  officer?: boolean;
  agent?: boolean;
}

export interface UBO {
  fullName?: string;
  gender?: string;
  nationality?: string;
  dob?: string; // Consider Date if parsed
  countryOfBirth?: string;
  dualCitizenship?: string;
  residentialAddress?: string;
  homeCountryAddress?: string;
  uaeAddress?: string;
  mobileNumber?: string;
  email?: string;
  bankName?: string;
  bankBranchAddress?: string;
  iban?: string;
}

export interface KYCCompliance {
  entityName?: string;
  legalType?: string;
  tradingName?: string;
  incorporationDate?: string;
  incorporationPlace?: string;
  registrationAuthority?: string;
  licenseNumber?: string;
  registeredAddress?: string;
  businessAddress?: string;
  industryType?: string;
  natureOfBusiness?: string;
  operatingCountries?: string[];
  customerNationalities?: string[];
  supplierNationalities?: string[];
  transactionChannels?: string[];
  contactPerson?: ContactPerson;
  parentCompany?: string;
  isSanctioned?: boolean;
  pepStatus?: PepStatus;
  isInSanctionList?: boolean;
  sanctionListDetails?: string;
  ubo?: UBO;
}
