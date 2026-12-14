import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import {
  EmployeeSalaryStructure,
  PayrollRun,
  PayrollItem,
} from "../../model/payroll";
import { ApiService } from "../api.service";

@Injectable({ providedIn: "root" })
export class PayrollService {
  private endpoint = `payroll`; // ADJUST to match your existing services' base URL pattern

  constructor(private apiService: ApiService) {}

  getSalaryStructure(employeeId: string): Observable<{
    current: EmployeeSalaryStructure | null;
    history: EmployeeSalaryStructure[];
  }> {
    return this.apiService.get<any>(
      `${this.endpoint}/salary-structure/${employeeId}`,
    );
  }

  saveSalaryStructure(
    employeeId: string,
    data: Partial<EmployeeSalaryStructure>,
  ): Observable<any> {
    return this.apiService.post<any>(
      `${this.endpoint}/salary-structure/${employeeId}`,
      data,
    );
  }

  getPayrollRuns(): Observable<{ data: PayrollRun[] }> {
    return this.apiService.get<any>(`${this.endpoint}/runs`);
  }

  // generatePayrollRun(month: number, year: number): Observable<any> {
  //   return this.apiService.post<any>(`${this.endpoint}/runs`, { month, year });
  // }

  getPayrollRunDetails(
    id: number,
  ): Observable<{ run: PayrollRun; items: PayrollItem[] }> {
    return this.apiService.get<any>(`${this.endpoint}/runs/${id}`);
  }

  markPayrollRunAsPaid(id: number): Observable<any> {
    return this.apiService.put<any>(
      `${this.endpoint}/runs/${id}/mark-paid`,
      {},
    );
  }

  updatePayrollItem(id: number, data: Partial<PayrollItem>): Observable<any> {
    return this.apiService.put<any>(`${this.endpoint}/items/${id}`, data);
  }

  getPayrollHistory(employeeId: string): Observable<{ data: PayrollItem[] }> {
    return this.apiService.get<any>(
      `${this.endpoint}/employees/${employeeId}/history`,
    );
  }

  recomputePayrollRun(id: number): Observable<any> {
    return this.apiService.put<any>(
      `${this.endpoint}/runs/${id}/recompute`,
      {},
    );
  }

  generatePayrollRun(
    month: number,
    year: number,
    currency: string = "AED",
  ): Observable<any> {
    return this.apiService.post<any>(`${this.endpoint}/runs`, {
      month,
      year,
      currency,
    });
  }

  generateAllPayrollRuns(month: number, year: number): Observable<any> {
    return this.apiService.post<any>(`${this.endpoint}/runs/generate-all`, {
      month,
      year,
    });
  }
}
