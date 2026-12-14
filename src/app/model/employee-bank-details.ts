import { Employee } from "./employe";

export interface EmployeeBankDetails {
  employee?: Employee;
  bankDetails?: {
    bankName?: string;
    accountNumber?: string;
    iban?: string;
    branch?: string;
  } | null;
}
