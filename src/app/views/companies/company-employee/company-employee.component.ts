import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, inject } from "@angular/core";
import { ReactiveFormsModule, FormBuilder } from "@angular/forms";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButton, MatIconButton } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatDialog } from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatTableModule } from "@angular/material/table";
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Company } from "../../../../app/model/company";
import { Pagination } from "../../../../app/model/company-service";
import { Country, COUNTRIES } from "../../../../app/model/country";
import { AuthService } from "../../auth/auth.service";
import { EmployeeService } from "../../employees/employee.service";
import { CompanyEmployee, Employee } from "../../../model/employe";
import * as XLSX from "xlsx";
import { CompanyEmployeeModalComponent } from "./company-employee-modal/company-employee-modal.component";
import { RouterLink } from "@angular/router";

@Component({
  selector: "app-company-employee",
  standalone: true,
  imports: [
    MatTableModule,
    MatButton,
    MatIcon,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    CommonModule,
    MatExpansionModule,
    MatFormField,
    MatLabel,
    MatInputModule,
    NgbAlertModule,
    MatProgressBarModule,
    ReactiveFormsModule,
    MatPaginatorModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatSlideToggleModule,
    RouterLink,
    MatIconButton,
  ],
  templateUrl: "./company-employee.component.html",
  styleUrl: "./company-employee.component.scss",
})
export class CompanyEmployeeComponent {
  selectedCompany!: Company;
  dialog = inject(MatDialog);
  displayedColumns: string[] = ["name", "employees", "accountManagers"];
  dataSource: CompanyEmployee[] = [];
  isLoading = false;
  alertMessage: string | null = null;

  panelOpenState = false;
  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };

  pageIndex = 0;
  searchTerm?: string;
  role: string | null = null;
  countries: Country[] = COUNTRIES;
  isMobile = false;

  constructor(
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef,
    private employeeService: EmployeeService,
    private fb: FormBuilder,
    private authService: AuthService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
  }

  ngOnInit() {
    this.checkMobileView();

    this.loadCompanies();
    window.addEventListener("resize", this.checkMobileView.bind(this));
  }

  ngOnDestroy() {
    window.removeEventListener("resize", this.checkMobileView.bind(this));
  }

  checkMobileView() {
    this.isMobile = window.innerWidth < 768;
  }

  loadCompanies() {
    this.isLoading = true;
    this.employeeService
      .getEmployeesBasedOnCompanies(this.pagination, this.searchTerm)
      .subscribe({
        next: (companies) => {
          this.isLoading = false;
          this.dataSource = companies.data || [];
          this.pagination = companies.pagination || {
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
            error.message || "Something went wrong, please try again.";
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
  }

  applyFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();
    this.searchTerm = filterValue;

    if (this.searchTerm.length >= 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadCompanies();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadCompanies();
    }
  }

  clearSearch(input: HTMLInputElement) {
    this.searchTerm = "";
    input.value = "";
    if (this.searchTerm.length >= 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadCompanies();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadCompanies();
    }
  }

  closeAlert() {
    this.alertMessage = null;
  }

  onPageChange(event?: PageEvent) {
    if (event) {
      if (this.pagination.pageSize !== event.pageSize) {
        this.pagination.pageSize = event.pageSize;
        this.pagination.currentPage = 1;
        this.pageIndex = 0;
      } else {
        this.pagination.currentPage = (event.pageIndex || 0) + 1;
        this.pageIndex = event.pageIndex || 0;
      }
      this.loadCompanies();
    }
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "proadmin" ||
      this.role?.toLowerCase() === "accountingadmin"
    );
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() == "superadmin";
  }

  showNoServiceToggle(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() == "proadmin"
    );
  }

  getAllCompaniesAndExport() {
    this.isLoading = true;
    let pagination: Pagination = { ...this.pagination, pageSize: 9999999 };
    this.employeeService
      .getEmployeesBasedOnCompanies(pagination, this.searchTerm)
      .subscribe({
        next: (services) => {
          this.isLoading = false;
          this.exportToExcel(services.data || []);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  onToggleChange() {
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.loadCompanies();
  }

  getEmployeeNames(employees?: Employee[]): string {
    return (
      employees?.map((emp) => `${emp.firstName} ${emp.lastName}`).join(", ") ||
      ""
    );
  }

  onOpenModal(event: Event, companyEmployee: CompanyEmployee) {
    event.stopImmediatePropagation();
    const dialogRef = this.dialog.open(CompanyEmployeeModalComponent, {
      maxWidth: "500px",
      width: "500px",
      data: companyEmployee,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        let accountManagers = result.accountManagers;
        let accountManagerIds: string[] = accountManagers
          .map((accountManager: Employee) => accountManager.id)
          .filter((id: string): id is string => id !== undefined);

        this.employeeService
          .updateAccountManagersForCompany(
            accountManagerIds,
            companyEmployee.companyId,
          )
          .subscribe({
            next: (response) => {
              this.loadCompanies();
            },
            error: (error) => {
              this.alertMessage =
                error.message || "Something went wrong, please try again.";
            },
          });
      }
    });
  }

  exportToExcel(companies: CompanyEmployee[]) {
    const exportData: CompanyEmployeeExportData[] = companies.map(
      (company: CompanyEmployee) => {
        return {
          companyName: company.companyName ?? "",
          employe: this.getEmployeeNames(company.employees) ?? "",
        };
      },
    );

    const summaryRow: CompanyEmployeeExportData = {
      companyName: "",
      employees: [],
    };

    exportData.push(summaryRow);

    // Create an empty worksheet to start from scratch
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);

    // Add title and headers
    const headers = [`${companies.length} companies`];
    const contentHeaders = ["Name", "Employees"];

    XLSX.utils.sheet_add_aoa(worksheet, [headers], { origin: "A1" });
    XLSX.utils.sheet_add_aoa(worksheet, [contentHeaders], { origin: "A2" });

    // Add data starting from row A3 to avoid overwriting headers
    XLSX.utils.sheet_add_json(worksheet, exportData, {
      origin: "A3",
      skipHeader: true,
    });

    const lastColumnIndex = exportData[0]
      ? Object.keys(exportData[0]).length - 1
      : 0;
    worksheet["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: lastColumnIndex } },
    ];

    worksheet["!cols"] = [{ wch: 50 }, { wch: 50 }, { wch: 25 }, { wch: 15 }];

    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Services");

    XLSX.writeFile(workbook, `companies-${new Date().toISOString()}.xlsx`);
  }
}

export interface CompanyEmployeeExportData {
  companyName: string;
  employees?: Employee[];
}
