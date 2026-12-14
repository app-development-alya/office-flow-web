import { NgIf, CommonModule } from "@angular/common";
import { Component, inject } from "@angular/core";
import { FormBuilder, ReactiveFormsModule } from "@angular/forms";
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
import { CompanyService, Pagination } from "../../../model/company-service";
import { Employee } from "../../../model/employe";
import { ServiceFilterRequest } from "../../../model/service-filter-request";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { timeAgo } from ".././../../common/date.format";
import { CompanyDocumentsComponent } from "../../companies/company-detail/documents/company-documents/company-documents.component";
import {
  formatDate,
  ServiceExportData,
} from "../../company-services/list-services/list-services.component";
import { InvoiceEditStatusModalComponent } from "../invoice-edit-status-modal/invoice-edit-status-modal.component";
import * as XLSX from "xlsx";

@Component({
  selector: "app-services-completed-invoice",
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
  templateUrl: "./services-completed-invoice.component.html",
  styleUrl: "./services-completed-invoice.component.scss",
})
export class ServicesCompletedInvoiceComponent {
  services: CompanyService[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "name",
    "remarks",
    "startdate",
    "enddate",
    "employee",
    "updatedat",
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
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private companyService: CompanyManager,
    private authService: AuthService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";
    this.filter = {
      categories: [],
      employees: [],
      companies: [],
      startDate: null,
    };

    this.currentFilter = this.filter;

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
  }

  ngOnInit(): void {
    this.getServicesWithCompletedInvoice();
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

  getServicesWithCompletedInvoice() {
    this.isLoading = true;
    this.companyService
      .getAllCompanyServicesWithCompletedInvoice(
        this.currentFilter,
        this.pagination,
      )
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
    this.getServicesWithCompletedInvoice();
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
        this.pagination = {
          totalPages: 0,
          totalRecords: 0,
          currentPage: 1,
          pageSize: 10,
        };
        this.getServicesWithCompletedInvoice();
      }
    });
  }

  getAllInvoiceAndExport() {
    this.isLoading = true;
    let pagination: Pagination = { ...this.pagination, pageSize: 9999999 };
    pagination.currentPage = 1;
    this.companyService
      .getAllCompanyServicesWithCompletedInvoice(this.currentFilter, pagination)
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
        workStartDate: formatDate(service.startDate),
        workEndDate: formatDate(service.endDate),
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
    const headers = [`${this.getServiceLabel()} with Completed invoices`];
    const contentHeaders = [
      "Number",
      "Company",
      "Service",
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

  deleteInvoiceCompletedStatus(event: Event, service: CompanyService) {
    this.isLoading = true;
    this.companyService
      .updateInvoiceStatusAndRemarks(service.id ?? "", "", false)
      .subscribe({
        next: () => {
          this.getServicesWithCompletedInvoice();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }
}
