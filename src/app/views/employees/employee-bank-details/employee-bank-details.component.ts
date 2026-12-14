import { NgIf, CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, inject } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatDialog } from "@angular/material/dialog";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatTableModule } from "@angular/material/table";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Pagination } from "../../../model/company-service";
import { EmployeeService } from "../../employees/employee.service";
import { EmployeeBankDetailsModalComponent } from "./employee-bank-details-modal/employee-bank-details-modal.component";
import { EmployeeBankDetails } from "../../../model/employee-bank-details";
import { AuthService } from "../../auth/auth.service";
import * as XLSX from "xlsx";
import { MatSlideToggle } from "@angular/material/slide-toggle";

@Component({
  selector: "app-employee-bank-details",
  standalone: true,
  imports: [
    MatTableModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatFormField,
    MatLabel,
    MatInputModule,
    NgbAlertModule,
    MatProgressBarModule,
    MatIcon,
    NgIf,
    CommonModule,
    MatPaginatorModule,
    MatIconModule,
    MatButtonModule,
    MatSlideToggle,
  ],
  templateUrl: "./employee-bank-details.component.html",
  styleUrl: "./employee-bank-details.component.scss",
})
export class EmployeeBankDetailsComponent {
  dialog = inject(MatDialog);

  displayedColumns: string[] = [
    "employee",
    "bankName",
    "accountNumber",
    "iban",
    "branch",
    "actions",
  ];

  dataSource: EmployeeBankDetails[] = [];
  isLoading = false;
  alertMessage: string | null = null;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 25,
  };
  pageIndex = 0;
  searchTerm?: string;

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
  isExporting = false;
  isFromEmployees = false;
  showResignedEmployees = false;

  constructor(
    private changeDetectorRef: ChangeDetectorRef,
    private employeeService: EmployeeService,
    private authService: AuthService,
  ) {
    this.isFromEmployees = history.state.isFromEmployees || false;
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.loadEmployeesBankDetails();
  }

  loadEmployeesBankDetails() {
    this.isLoading = true;
    this.employeeService
      .getEmployeesBankDetails(
        this.pagination,
        this.searchTerm,
        this.showResignedEmployees,
      )
      .subscribe({
        next: (employees) => {
          this.isLoading = false;
          this.dataSource = employees.data || [];
          this.pagination = employees.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.changeDetectorRef.detectChanges();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  onOpenModal(event: Event, row: EmployeeBankDetails) {
    event.stopImmediatePropagation();
    const dialogRef = this.dialog.open(EmployeeBankDetailsModalComponent, {
      maxWidth: "90vh",
      maxHeight: "90vh",
      data: row,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadEmployeesBankDetails();
      }
    });
  }

  onDelete(event: Event, row: EmployeeBankDetails) {
    event.stopImmediatePropagation();
    if (!row.bankDetails) return;
    if (
      !confirm(
        `Remove bank details for ${row.employee?.firstName} ${row.employee?.lastName}?`,
      )
    )
      return;

    this.isLoading = true;
    this.employeeService.deleteEmployeeBankDetails(row.employee?.id).subscribe({
      next: () => this.loadEmployeesBankDetails(),
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  applyFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    this.searchTerm = input.value.trim().toLowerCase();

    if (this.searchTerm.length > 2 || this.searchTerm.length === 0) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployeesBankDetails();
    }
  }

  onPageChange(event?: PageEvent) {
    if (!event) return;
    if (this.pagination.pageSize !== event.pageSize) {
      this.pagination.pageSize = event.pageSize;
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
    } else {
      this.pagination.currentPage = (event.pageIndex || 0) + 1;
      this.pageIndex = event.pageIndex || 0;
    }
    this.loadEmployeesBankDetails();
  }

  getInitials(firstName?: string, lastName?: string): string {
    return (
      (firstName?.[0]?.toUpperCase() ?? "") +
      (lastName?.[0]?.toUpperCase() ?? "")
    );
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

  copyToClipboard(value?: string, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    navigator.clipboard.writeText(value ?? "").then(() => {
      this.alertMessage = "Copied to clipboard";
      this.changeDetectorRef.detectChanges();
      setTimeout(() => {
        this.alertMessage = null;
        this.changeDetectorRef.detectChanges();
      }, 1500);
    });
  }

  exportToExcel(): void {
    this.isExporting = true;

    // Fetch the full list (not just the current page) using the same endpoint
    const fullPagination: Pagination = {
      ...this.pagination,
      currentPage: 1,
      pageSize: this.pagination.totalRecords || 1000,
    };

    this.employeeService
      .getEmployeesBankDetails(fullPagination, this.searchTerm)
      .subscribe({
        next: (response) => {
          this.isExporting = false;
          const rows = (response.data || []).map(
            (row: EmployeeBankDetails) => ({
              Employee: `${row.employee?.firstName} ${row.employee?.lastName}`,
              Email: row.employee?.email,
              "Bank Name": row.bankDetails?.bankName || "",
              "Account Number": row.bankDetails?.accountNumber || "",
              IBAN: row.bankDetails?.iban || "",
              Branch: row.bankDetails?.branch || "",
            }),
          );

          const worksheet = XLSX.utils.json_to_sheet(rows);
          worksheet["!cols"] = [
            { wch: 24 },
            { wch: 28 },
            { wch: 20 },
            { wch: 20 },
            { wch: 26 },
            { wch: 20 },
          ];

          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, worksheet, "Bank Details");

          const dateStr = new Date().toISOString().slice(0, 10);
          XLSX.writeFile(workbook, `employee-bank-details-${dateStr}.xlsx`);
        },
        error: (error) => {
          this.isExporting = false;
          this.alertMessage =
            error.message || "Failed to export. Please try again.";
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  clearSearch(input: HTMLInputElement) {
    this.searchTerm = "";
    input.value = "";
    if (this.searchTerm.length >= 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployeesBankDetails();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployeesBankDetails();
    }
  }

  onToggleChange() {
    this.showResignedEmployees = !this.showResignedEmployees;
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.loadEmployeesBankDetails();
  }
}
