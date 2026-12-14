import { NgIf, CommonModule } from "@angular/common";
import { Component, inject } from "@angular/core";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatDialog } from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { timeAgo } from "../../../common/date.format";
import { CompanyService, Pagination } from "../../../model/company-service";
import { ServiceFilterRequest } from "../../../model/service-filter-request";
import { AuthService } from "../../../views/auth/auth.service";
import { CompanyDocumentsComponent } from "../../../views/companies/company-detail/documents/company-documents/company-documents.component";
import { CompanyManager } from "../../../views/companies/company.manager";
import { EmployeeService } from "../../../views/employees/employee.service";
import {
  formatDate,
  ServiceExportData,
} from "../../company-services/list-services/list-services.component";
import { Employee } from "../../../model/employe";
import { InvoiceEditStatusModalComponent } from "../invoice-edit-status-modal/invoice-edit-status-modal.component";
import * as XLSX from "xlsx";
import { dateRangeValidator } from "../../../common/validator";
import { InvoiceFilterRequest } from "../../../model/invoice-filter-request";
import _ from "lodash";
import { I } from "@angular/cdk/keycodes";

@Component({
  selector: "app-services-without-invoice",
  standalone: true,
  imports: [
    NgIf,
    MatFormFieldModule,
    MatDatepickerModule,
    MatTableModule,
    CommonModule,
    MatInputModule,
    MatCardModule,
    NgbAlertModule,
    MatProgressBarModule,
    MatSelectModule,
    MatIcon,
    MatGridListModule,
    MatSelectModule,
    MatExpansionModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    ReactiveFormsModule,
    CommonModule,
    MatAutocompleteModule,
    MatPaginatorModule,
    MatTabsModule,
  ],
  templateUrl: "./services-without-invoice.component.html",
  styleUrl: "./services-without-invoice.component.scss",
})
export class ServicesWithoutInvoiceComponent {
  services: CompanyService[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "name",
    "proposalAmount",
    "invoiceAmount",
    "startdate",
    "enddate",
    "employee",
    "actions",
  ];

  alertMessage: string | null = null;
  filter: ServiceFilterRequest;
  currentFilter: ServiceFilterRequest;

  dialog = inject(MatDialog);
  role: string | null = null;
  employeeId: string | null = "-1";
  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };

  pageIndex = 0;

  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;

  serviceLabel?: string | null = null;
  isSidebarOpen: boolean = false;
  employees: Employee[] = [];

  filterForm: FormGroup;
  isFilterPanelOpen = false;
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    private companyService: CompanyManager,
    private authService: AuthService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";
    this.filter = {
      startDate: null,
      endDate: null,
    };

    this.currentFilter = this.filter;

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });

    this.filterForm = this.fb.group(
      {
        fromDate: new FormControl(null, Validators.required),
        toDate: new FormControl(null, Validators.required),
      },
      { validators: dateRangeValidator() },
    );
  }

  ngOnInit(): void {
    this.getServicesWithoutInvoice();
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() === "superadmin";
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin"
    );
  }

  isAccountingAdmin(): boolean {
    return this.role?.toLowerCase() === "accountingadmin";
  }
  isRestrictedEmployee(): boolean {
    return this.role?.toLowerCase() === "restrictedemployee";
  }

  getServicesWithoutInvoice() {
    this.isLoading = true;
    this.companyService
      .getAllCompanyServicesWithoutInvoice(this.currentFilter, this.pagination)
      .subscribe({
        next: (companyServices) => {
          this.services = companyServices.data || [];
          this.pagination = companyServices.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.isLoading = false;
          this.serviceLabel = this.getServiceLabel();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  onOpenDocuments(event: Event, companyService: CompanyService) {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
      minHeight: "600px",
      data: { companyService: companyService },
    };
    this.dialog.open(CompanyDocumentsComponent, dialogConfig);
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
    }
    this.getServicesWithoutInvoice();
  }

  getStatusOrDateColor(): string | undefined {
    return "orange";
  }

  getPhasePercentage(percentage?: number): string {
    if (percentage) {
      return `${percentage}%`;
    } else {
      return "--";
    }
  }

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  getServiceLabel(): string {
    const { startDate, endDate } = this.currentFilter;
    const totalRecords = this.pagination.totalRecords;

    if (startDate && endDate) {
      return `${totalRecords} services between ${formatDate(
        startDate,
      )} and ${formatDate(endDate)}`;
    } else if (startDate) {
      return `${totalRecords} services starting ${formatDate(startDate)}`;
    } else if (endDate) {
      return `${totalRecords} services ending ${formatDate(endDate)}`;
    }

    return `${totalRecords} services`;
  }

  closeAlert() {
    this.alertMessage = null;
  }

  onOpenModal(event: Event, service?: CompanyService) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      maxWidth: "600px",
      height: this.maxHeight,
      data: service,
    };
    const dialogRef = this.dialog.open(
      InvoiceEditStatusModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result && service) {
        this.getServicesWithoutInvoice();
      }
    });
  }

  getAllInvoiceAndExport() {
    this.isLoading = true;
    let pagination: Pagination = { ...this.pagination, pageSize: 9999999 };
    pagination.currentPage = 1;
    this.companyService
      .getAllCompanyServicesWithoutInvoice(this.currentFilter, pagination)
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

  exportToExcel(services: CompanyService[]) {
    const exportData: ServiceExportData[] = services.map((service: any) => {
      return {
        number: service.serviceNumber ?? "",
        company: service.company?.name ?? "",
        service: service.service?.name ?? "",
        totalInvoicedAmount: service.totalInvoicedAmount ?? "",
        totalProposalAmount: service.totalProposalAmount ?? "",
        workStartDate: service.startDate ? formatDate(service.startDate) : "",
        workEndDate: service.endDate ? formatDate(service.endDate) : "",
        employee: `${service.employee?.firstName ?? ""} ${
          service.employee?.lastName ?? ""
        }`,
        status: service.status?.name,
        completion: service.phase?.percentage,
      };
    });

    const summaryRow: ServiceExportData = {
      number: "",
      company: "",
      service: "",
      totalInvoicedAmount: "",
      totalProposalAmount: "",
      workStartDate: "",
      workEndDate: "",
      employee: "",
      status: "",
      completion: "",
    };

    exportData.push(summaryRow);

    // Create an empty worksheet to start from scratch
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);

    // Add title and headers
    const headers = [`${this.getServiceLabel()} Pending invoices`];
    const contentHeaders = [
      "SR Number",
      "Company",
      "Service",
      "InvoiceAmount",
      "Proposal Amount",
      "Start Date",
      "End Date",
      "Employee",
      "Status",
      "Completion (%)",
    ];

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

    worksheet["!cols"] = [
      { wch: 15 },
      { wch: 50 },
      { wch: 35 },
      { wch: 15 },
      { wch: 15 },
      { wch: 25 },
      { wch: 15 },
      { wch: 35 },
      { wch: 15 },
      { wch: 25 },
    ];

    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Services");

    XLSX.writeFile(workbook, `services-${new Date().toISOString()}.xlsx`);
  }

  compareStartAndEndDates() {
    const fromDate = this.filterForm.get("fromDate")?.value;
    const toDate = this.filterForm.get("toDate")?.value;

    let isStartAndEndDateValid =
      !fromDate || !toDate || new Date(fromDate) <= new Date(toDate);

    if (!isStartAndEndDateValid) {
      this.filterForm.get("fromDate")?.setErrors({ dateInvalid: true });
      this.filterForm.get("toDate")?.setErrors({ dateInvalid: true });
    } else {
      this.filterForm.get("fromDate")?.setErrors(null);
      this.filterForm.get("toDate")?.setErrors(null);
    }
  }

  togglePanel() {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
  }

  isFilterChanged(): boolean {
    return _.isEqual(this.currentFilter, this.filter);
  }

  clearFilter() {
    this.filterForm?.reset({
      fromDate: null,
      toDate: null,
    });

    this.currentFilter = this.filter;
    this.getServicesWithoutInvoice();
  }

  applyFilter() {
    this.isFilterPanelOpen = false;
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.currentFilter = this.getCurrentFilterValues();
    this.getServicesWithoutInvoice();
  }

  getCurrentFilterValues(): InvoiceFilterRequest {
    return {
      fromDate: this.filterForm?.get("fromDate")?.value || null,
      toDate: this.filterForm?.get("toDate")?.value || null,
    };
  }
}
