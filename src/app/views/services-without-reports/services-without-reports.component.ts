import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { NgIf, CommonModule } from "@angular/common";
import { Component, ElementRef, inject, ViewChild } from "@angular/core";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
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
import _ from "lodash";
import { Observable, startWith, map } from "rxjs";
import { timeAgo } from "../../../app/common/date.format";
import { EventBusService } from "../../../app/common/event-bus-service";
import { Company } from "../../../app/model/company";
import { CompanyService, Pagination } from "../../../app/model/company-service";
import { Employee } from "../../../app/model/employe";
import { Filter } from "../../../app/model/filter";
import { Region } from "../../../app/model/region";
import { Status } from "../../../app/model/service";
import { ServiceCategory } from "../../../app/model/service-category";
import { AuthService } from "../auth/auth.service";
import { CompanyManager } from "../companies/company.manager";
import { EmployeeService } from "../employees/employee.service";
import { ServiceExportData } from "../in-review-services/in-review-services.component";
import { RegionService } from "../regions/region.service";
import { formatDate } from "../company-services/list-services/list-services.component";
import * as XLSX from "xlsx";
import { ServiceReportsComponent } from "../companies/company-service-detail/service-reports/service-reports.component";

@Component({
  selector: "app-services-without-reports",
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
  templateUrl: "./services-without-reports.component.html",
  styleUrl: "./services-without-reports.component.scss",
})
export class ServicesWithoutReportsComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("categoryInput") categoryInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  isFilterPanelOpen = false;
  services: CompanyService[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "number",
    "client",
    "name",
    "fromDate",
    "toDate",
    "startdate",
    "enddate",
    "employee",
    "updatedat",
    "actions",
  ];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedCompanies: Company[] = [];

  companies: Company[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();

  employees: Employee[] = [];
  filteredEmployees: Observable<Employee[]> = new Observable<Employee[]>();
  selectedEmployees: Employee[] = [];

  categories: ServiceCategory[] = [];
  filteredCategories: Observable<ServiceCategory[]> = new Observable<
    ServiceCategory[]
  >();
  selectedCategories: ServiceCategory[] = [];

  statuses: Status[] = [
    { name: "To Do", type: "TODO" },
    { name: "In Progress", type: "INPROGRESS" },
    { name: "Completed", type: "COMPLETED" },
  ];

  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: Status[] = [];
  isEndingThisWeek?: boolean = false;
  isEndingThisMonth?: boolean = false;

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

  isSidebarOpen: boolean = false;

  regions: Region[] = [];
  isLoadingEmployees = false;

  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 99999,
  };

  endDate: Date | null = null;
  appliedFilters: Filter[] = [];
  serviceLabel?: string | null = null;

  selectedRegions: number[] = [];

  isAuditReport = true;
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    private companyService: CompanyManager,
    private authService: AuthService,
    private regionService: RegionService,
    private eventBus: EventBusService,
  ) {
    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
  }

  ngOnInit(): void {
    this.isAuditReport = history.state.isAuditReport ?? true;
    this.getServices();
  }

  isSuperAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin"
    );
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin"
    );
  }

  isRestrictedEmployee(): boolean {
    return this.role?.toLowerCase() === "restrictedemployee";
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getServices() {
    this.isLoading = true;
    this.companyService
      .getAllCompanyServicesWithoutreports(this.pagination, this.isAuditReport)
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

  togglePanel() {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
  }

  onOpenModal(companyService: CompanyService) {
    // const url = `companies/${companyService.companyId}/service/${companyService.id}`;
    // this.router.navigate([url], {
    //   state: {
    //     companyService: companyService,
    //     employees: this.employees,
    //     isFromListServices: true,
    //   },
    // });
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
    this.getServices();
  }

  getStatusOrDateColor(
    status?: string | undefined,
    date?: Date | string | undefined | null,
  ): string | undefined {
    if (date) {
      const today = new Date();
      const dateInLocal = new Date(date);
      dateInLocal.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      if (dateInLocal < today && status !== "COMPLETED") {
        return "red";
      }
    }

    switch (status) {
      case "INPROGRESS":
        return "orange";
      case "COMPLETED":
        return "green";
      case "TODO":
        return "grey";
      default:
        return undefined;
    }
  }

  getPhasePercentage(percentage?: number): string {
    if (percentage) {
      return `${percentage}%`;
    } else {
      return "--";
    }
  }

  getTimeAgo(updatedAt?: string | Date | null): string {
    if (!updatedAt) return "—";
    const value =
      updatedAt instanceof Date ? updatedAt.toISOString() : updatedAt;
    return timeAgo(value);
  }

  capitalizeFirstLetter(text: string): string {
    if (!text) return text; // Return early if the text is empty or null
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }

  getServiceLabel(): string {
    return this.getFilteredServiceLabel();
  }

  getFilteredServiceLabel(): string {
    const totalRecords = this.pagination.totalRecords;
    return `${totalRecords} services`;
  }

  getServicesAndExport() {
    this.getAllServicesAndExport();
  }

  getAllServicesAndExport() {
    this.isLoading = true;
    let pagination: Pagination = {
      currentPage: 1,
      pageSize: 9999999,
    };

    this.companyService
      .getAllCompanyServicesWithoutreports(pagination, this.isAuditReport)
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

  onOpenReports(event: Event, companyService: CompanyService) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      height: this.maxHeight,
      width: this.maxWidth,
      data: { companyService: companyService },
    };
    this.dialog.open(ServiceReportsComponent, dialogConfig);
  }

  exportToExcel(services: CompanyService[]) {
    const exportData: ServiceExportData[] = services.map((service: any) => {
      return {
        number: service.serviceNumber ?? "",
        company: service.company?.name ?? "",
        service: service.service?.name ?? "",
        workStartDate: service.startDate ? formatDate(service.startDate) : "",
        workEndDate: service.endDate ? formatDate(service.endDate) : "",
        projectFromDate: service.fromDate ? formatDate(service.fromDate) : "",
        projectToDate: service.toDate ? formatDate(service.toDate) : "",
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
      projectFromDate: "",
      projectToDate: "",
      employee: "",
      status: "",
      completion: "",
    };

    exportData.push(summaryRow);

    // Create an empty worksheet to start from scratch
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);

    // Add title and headers
    const headers = [`${this.getServiceLabel()}`];
    const contentHeaders = [
      "Number",
      "Company",
      "Service",
      "Start Date",
      "End Date",
      "Project From Date",
      "Project To Date",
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
      { wch: 20 },
      { wch: 50 },
      { wch: 35 },
      { wch: 25 },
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
}
