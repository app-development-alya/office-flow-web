import { Company } from "./company";
import { Employee } from "./employe";
import { ServiceCategory } from "./service-category";

export interface MonthWiseService {
  month: string; // e.g., "Jan", "Feb", etc.
  totalServices: number;
  completedServices: number;
  overdueServices: number;
  inProgressServices: number;
  todoServices: number;
}

export interface CategoryWiseService {
  category: ServiceCategory;
  totalServices: number;
  completedServices: number;
  overdueServices: number;
}

export interface EmployeeWiseService {
  employee: Employee;
  totalServices: number;
  completedServices: number;
  overdueServices: number;
}

export interface CompanyWiseService {
  company: Company;
  totalServices: number;
  completedServices: number;
  overdueServices: number;
  inProgressServices: number;
}

export interface ServiceInsights {
  monthWise: MonthWiseService[];
  categoryWise: CategoryWiseService[];
  employeeWise: EmployeeWiseService[];
  companyWise: CompanyWiseService[];
}

export interface ServiceInsightsResponse {
  data: ServiceInsights;
}
