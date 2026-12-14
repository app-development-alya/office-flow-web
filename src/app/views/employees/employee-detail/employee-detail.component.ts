import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { MatCardModule } from "@angular/material/card";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatDialog } from "@angular/material/dialog";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { EmployeeService } from "../employee.service"; // ADJUST if method names below differ
import { EmployeeSalaryStructure, PayrollItem } from "../../../model/payroll";
import { EmployeeBankDetailsModalComponent } from "../employee-bank-details/employee-bank-details-modal/employee-bank-details-modal.component";
import { SalaryStructureModalComponent } from "../../payroll/salary-structure-modal/salary-structure-modal.component";
import { EmployeeModalComponent } from "../employee-modal-component/employee-modal-component";
import { EmployeeComplianceModalComponent } from "../../hr/employee-compliance/employee-compliance-modal/employee-compliance-modal.component";
import { MatExpansionModule } from "@angular/material/expansion";
import { AuthService } from "../../auth/auth.service";
import {
  Employee,
  Compliance,
  EmployeeCompliance,
} from "../../../model/employe";
import { Region } from "../../../model/region";
import { PayrollService } from "../../../common/services/payroll-service";
import { MatSelectModule } from "@angular/material/select";
import { MatFormFieldModule } from "@angular/material/form-field";
import { LeaveService } from "../../hr/leave-service";
import { LeaveSummary } from "../../../model/leave";
import { MoneyPipe } from "../../../common/money.pipe";

@Component({
  selector: "app-employee-detail",
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    NgbAlertModule,
    MatExpansionModule,
    MatSelectModule,
    MatFormFieldModule,
    MoneyPipe,
  ],
  templateUrl: "./employee-detail.component.html",
  styleUrl: "./employee-detail.component.scss",
})
export class EmployeeDetailComponent {
  employeeId!: string;
  isLoading = false;
  alertMessage: string | null = null;

  employee?: Employee;
  compliance?: Compliance;
  bankDetails: any = null;
  salaryStructure: EmployeeSalaryStructure | null = null;
  payrollHistory: PayrollItem[] = [];

  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];

  role: string | null = null;
  isFromEmployees = false;
  currentYear = new Date().getFullYear();
  leaveYear: number = this.currentYear;
  leaveYears: number[] = Array.from(
    { length: 5 },
    (_, i) => this.currentYear - i,
  );
  leaveSummary: LeaveSummary[] = [];
  loggedEmployeeId: string | null = null;
  employeeRole: string | null = null; // role of the employee being viewed
  constructor(
    private route: ActivatedRoute,
    private employeeService: EmployeeService,
    private payrollService: PayrollService,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef,
    private authService: AuthService,
    private leaveService: LeaveService,
  ) {
    // ADJUST param name to match your route config
    this.employeeId = this.route.snapshot.paramMap.get("id")!;
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.loggedEmployeeId = this.authService.getUser()?.employeeId || null;
    this.isFromEmployees = history.state.isFromEmployees || false;
    this.loadAll();
  }

  loadAll() {
    this.isLoading = true;
    this.employeeService.getAllEmployeeById(this.employeeId).subscribe({
      next: (employee: Employee) => {
        this.employee = employee || null;
        this.employeeRole = employee?.role?.toLowerCase() || null;
        this.cdr.detectChanges();
        this.loadPayrollSections();
      },
      error: () => this.loadPayrollSections(),
    });

    this.employeeService.getComplianceOfEmployee(this.employeeId).subscribe({
      next: (res: any) => {
        const record = res.data?.[0];
        this.employee = record?.employee || null;
        this.compliance = record?.compliance || null;
        this.cdr.detectChanges();
      },
    });

    this.employeeService.getBankDetailsOfEmployee(this.employeeId).subscribe({
      next: (res: any) => {
        this.bankDetails = res.data?.bankDetails || null;
        this.cdr.detectChanges();
      },
    });

    this.loadLeaveSummary();
  }

  editBankDetails() {
    const dialogRef = this.dialog.open(EmployeeBankDetailsModalComponent, {
      maxWidth: "90vh",
      maxHeight: "90vh",
      data: { employee: this.employee, bankDetails: this.bankDetails },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) this.loadAll();
    });
  }

  editSalaryStructure() {
    const dialogRef = this.dialog.open(SalaryStructureModalComponent, {
      maxWidth: "90vh",
      maxHeight: "90vh",
      data: { employeeId: this.employeeId, current: this.salaryStructure },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) this.loadAll();
    });
  }

  monthLabel(month: number): string {
    const names = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    return names[month - 1] || String(month);
  }

  isEmpty(value: any): boolean {
    return value === null || value === undefined || value === "";
  }

  closeAlert() {
    this.alertMessage = null;
  }

  editEmployee() {
    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
      data: this.employee,
    };

    const dialogRef = this.dialog.open(EmployeeModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.updateEmployee(result);
      }
    });
  }

  updateEmployee(employee: Employee) {
    this.isLoading = true;
    this.employeeService.updateEmployee(employee).subscribe({
      next: () => {
        this.loadAll();
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  editCompliance() {
    let employeeCompliance: EmployeeCompliance = {};

    employeeCompliance.employee = this.employee;
    employeeCompliance.compliance = this.compliance;

    const dialogConfig: any = {
      maxWidth: "90vh",
      maxHeight: "90vh",
      data: employeeCompliance,
    };

    const dialogRef = this.dialog.open(
      EmployeeComplianceModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        let employeeCompliance = result as EmployeeCompliance;
        this.updateEmployeeCompliance(employeeCompliance);
      }
    });
  }

  updateEmployeeCompliance(employee: EmployeeCompliance) {
    this.isLoading = true;
    this.employeeService.updateEmployeeCompliance(employee).subscribe({
      next: () => {
        this.loadAll();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  regionNames(regions?: Region[]): string {
    return (regions ?? [])
      .map((r) => r.name)
      .filter(Boolean)
      .join(", ");
  }

  getInitials(firstName?: string, lastName?: string): string {
    const f = firstName?.[0]?.toUpperCase() ?? "";
    const l = lastName?.[0]?.toUpperCase() ?? "";
    return f + l;
  }

  getBgColor(employeeId: string): string {
    const index = Math.abs(this.hashCode(employeeId)) % this.colors.length;
    return this.colors[index];
  }

  getTextColor(bgColor: string): string {
    const r = parseInt(bgColor.substr(1, 2), 16);
    const g = parseInt(bgColor.substr(3, 2), 16);
    const b = parseInt(bgColor.substr(5, 2), 16);

    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 125 ? "black" : "white";
  }

  hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return hash;
  }

  isSuperAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin"
    );
  }

  onLeaveYearChange(year: number) {
    this.leaveYear = year;
    this.loadLeaveSummary();
  }

  loadLeaveSummary() {
    // Adjust the argument to match what your service expects
    this.leaveService
      .getLeaveSummaryOfEmployee({
        employeeId: this.employeeId,
        year: this.leaveYear,
      })
      .subscribe({
        next: (res) => {
          this.leaveSummary = res.data || [];
          this.cdr.detectChanges();
        },
        error: () => {
          this.leaveSummary = [];
          this.cdr.detectChanges();
        },
      });
  }

  leaveTaken(item: LeaveSummary): number {
    return Number(item.totalLeavesTaken) || 0;
  }

  leaveUsedPercent(item: LeaveSummary): number {
    const quota = item.leaveQuota ?? 0;
    return Number(quota) > 0
      ? Math.min((this.leaveTaken(item) / Number(quota)) * 100, 100)
      : 0;
  }

  get isOwnRecord(): boolean {
    return (
      !!this.loggedEmployeeId &&
      String(this.loggedEmployeeId) === String(this.employeeId)
    );
  }

  get isRestrictedAdmin(): boolean {
    return this.role === "restrictedadmin";
  }

  get isRestrictedEmployee(): boolean {
    return this.employeeRole === "restrictedemployee";
  }

  // Full admins: anyone. restrictedadmin: restrictedemployee users only.
  canEditSalary(): boolean {
    return (
      this.isSuperAdmin() ||
      (this.isRestrictedAdmin && this.isRestrictedEmployee)
    );
  }

  // Anyone who can edit can also see. Everyone else sees only their own record.
  get showPayrollSections(): boolean {
    return this.canEditSalary() || this.isOwnRecord;
  }

  private loadPayrollSections() {
    // Don't call endpoints the backend would refuse (history returns 403).
    if (!this.showPayrollSections) {
      this.salaryStructure = null;
      this.payrollHistory = [];
      this.isLoading = false;
      this.cdr.detectChanges();
      return;
    }

    this.payrollService.getSalaryStructure(this.employeeId).subscribe({
      next: (res) => {
        this.salaryStructure = res.current;
        this.cdr.detectChanges();
      },
    });

    this.payrollService.getPayrollHistory(this.employeeId).subscribe({
      next: (res) => {
        this.isLoading = false;
        this.payrollHistory = res.data || [];
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.error?.message || "Something went wrong please try again!!!";
        this.cdr.detectChanges();
      },
    });
  }
}
