export interface EmployeeSalaryStructure {
  id?: number;
  employeeId: string;
  basicSalary: number;
  housingAllowance: number;
  transportAllowance: number;
  otherAllowance: number;
  effectiveFrom: string;
  effectiveTo?: string | null;
  createdBy?: string;
  createdAt?: string;
  currency?: string;
}

export interface PayrollRun {
  id: number;
  month: number;
  year: number;
  status: "processed" | "paid";
  processedAt?: string;
  processedBy?: string;
  paidAt?: string;
  paidBy?: string;
  employeeCount?: number;
  totalNetPay?: number;
  currency: string;
}

export interface PayrollItem {
  id: number;
  payrollRunId: number;
  employeeId: string;
  firstName?: string;
  lastName?: string;
  basicSalary: number;
  housingAllowance: number;
  transportAllowance: number;
  otherAllowance: number;
  totalDaysInMonth: number;
  lopDays: number;
  payableDays: number;
  bonus: number;
  otherAdditions: number;
  otherDeductions: number;
  grossPay: number;
  netPay: number;
  notes?: string;
  month?: number;
  year?: number;
  runStatus?: "processed" | "paid";
  processedAt?: string;
  paidAt?: string;
  updatedAt?: string;
  currency: string;
}
