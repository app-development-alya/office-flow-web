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
import { MatPaginatorModule } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import _ from "lodash";
import { Observable } from "rxjs";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { SelectionModel } from "@angular/cdk/collections";
import * as XLSX from "xlsx";
import {
  ServiceExportData,
  formatDate,
} from "../list-services/list-services.component";
import { EditGenerateServiceModalComponent } from "./edit-generate-service-modal/edit-generate-service-modal.component";
import { timeAgo } from "../../../common/date.format";
import { EventBusService } from "../../../common/event-bus-service";
import { dateRangeValidator } from "../../../common/validator";
import { Company } from "../../../model/company";
import {
  CompanyService,
  Pagination,
  toCompanyServiceRequest,
} from "../../../model/company-service";
import { Consultancy } from "../../../model/consultancy";
import { Employee } from "../../../model/employe";
import { Filter } from "../../../model/filter";
import { Region } from "../../../model/region";
import { Status } from "../../../model/service";
import { ServiceCategory } from "../../../model/service-category";
import { ServiceFilterRequest } from "../../../model/service-filter-request";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { EmployeeService } from "../../employees/employee.service";
import { RegionService } from "../../regions/region.service";

@Component({
  selector: "app-generate-company-services",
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
    MatCheckboxModule,
  ],
  templateUrl: "./generate-company-services.component.html",
  styleUrl: "./generate-company-services.component.scss",
})
export class GenerateCompanyServicesComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("categoryInput") categoryInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  filterForm: FormGroup;
  isFilterPanelOpen = false;
  services: CompanyService[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "client",
    "name",
    "employee",
    "staffAllocatedHours",
    "fromDate",
    "toDate",
    "officialDeadline",
    "actions",
  ];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedCompanies: Company[] = [];

  filter: ServiceFilterRequest;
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

  get categoryInputControl(): FormControl {
    return this.filterForm?.get("categoryInput") as FormControl;
  }

  get companyInputControl(): FormControl {
    return this.filterForm?.get("companyInput") as FormControl;
  }

  get employeeInputControl(): FormControl {
    return this.filterForm?.get("employeeInput") as FormControl;
  }

  get statusInputControl(): FormControl {
    return this.filterForm?.get("statusInput") as FormControl;
  }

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

  consultancyTitle = "";
  consultancy?: Consultancy | null;
  isForInReview = false;
  selection = new SelectionModel<any>(true, []);

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    private companyService: CompanyManager,
    private authService: AuthService,
    private regionService: RegionService,
    private companyManager: CompanyManager,
    private eventBus: EventBusService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";

    if (history.state.companiesFromConsultancy) {
      this.consultancy = history.state.companiesFromConsultancy;
      this.selectedCompanies = this.consultancy?.companies ?? [];
      this.consultancyTitle = `FOR ${this.consultancy?.name}`;
    }

    this.filter = {
      categories: [],
      employees: [],
      companies: [],
      startDate: null,
    };

    this.filterForm = this.fb.group(
      {
        employeeInput: [""],
        companyInput: [""],
        startDate: new FormControl(null),
      },
      { validators: dateRangeValidator() },
    );

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
  }

  ngOnInit(): void {
    this.getServices();
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getServices() {
    this.isLoading = true;
    this.companyService.getAllCompanyServicesToCreate().subscribe({
      next: (companyServices) => {
        this.services = companyServices.data || [];
        this.services.sort((a, b) => {
          const dateA = a.officialDeadline
            ? new Date(a.officialDeadline).getTime()
            : Infinity;
          const dateB = b.officialDeadline
            ? new Date(b.officialDeadline).getTime()
            : Infinity;
          return dateA - dateB;
        });

        this.isLoading = false;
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
    const url = `companies/${companyService.companyId}/service/${companyService.id}`;
    this.router.navigate([url], {
      state: {
        companyService: companyService,
        employees: this.employees,
        isFromListServices: true,
      },
    });
  }

  compareStartAndEndDates() {
    const startDate = this.filterForm.get("startDate")?.value;
    const endDate = this.filterForm.get("endDate")?.value;

    let isStartAndEndDateValid =
      !startDate || !endDate || new Date(startDate) <= new Date(endDate);

    if (!isStartAndEndDateValid) {
      this.filterForm.get("startDate")?.setErrors({ dateInvalid: true });
      this.filterForm.get("endDate")?.setErrors({ dateInvalid: true });
    } else {
      this.filterForm.get("startDate")?.setErrors(null);
      this.filterForm.get("endDate")?.setErrors(null);
    }
  }

  compareFromAndToDates() {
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

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  openConfirmDialog(): void {
    let message = "Are you sure you want to generate the selected services?";

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "400px",
      data: {
        title: "Confirm generate Services",
        message: message,
        cancelButtonTitle: "Cancel",
        submitButtonTitle: "Confirm",
        isHtml: true,
      },
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        const services = this.selection.selected;
        this.companyManager
          .generateCompanyServices(
            services.map((s) => toCompanyServiceRequest(s)),
          )
          .subscribe({
            next: () => {
              this.selection.clear();
              this.isLoading = false;
              this.alertMessage = `${services.length} service(s) generated successfully!!!`;
              this.selection.clear();
              this.getServices();
              this.eventBus.emit({
                type: "UPDATE_GENERATE_SERVICES_COUNT",
              });
            },
            error: (error) => {
              this.isLoading = false;
              this.selection.clear();
              this.alertMessage =
                error.message || "Something went wrong please try again!!!";
            },
          });
      }
    });
  }

  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.services.length;
    return numSelected === numRows;
  }

  selectAll() {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.services.forEach((row) => this.selection.select(row));
    }
  }

  onRowToggle(service: any, event: Event) {
    event.stopImmediatePropagation();
    this.selection.toggle(service);
  }

  hasSelection() {
    return this.selection.hasValue();
  }

  getDisplayedColumnsWithSelection(): string[] {
    return ["select", ...this.displayedColumns];
  }

  getServicesAndExport() {
    this.exportToExcel();
  }

  exportToExcel() {
    const exportData: ServiceExportData[] = this.services?.map(
      (service: any) => {
        return {
          company: service.company?.name ?? "",
          service: service.service?.name ?? "",
          projectFromDate: service.fromDate ? formatDate(service.fromDate) : "",
          projectToDate: service.toDate ? formatDate(service.toDate) : "",
          officialDeadline: service.officialDeadline
            ? formatDate(service.officialDeadline)
            : "",
          employee: `${service.employee?.firstName ?? ""} ${
            service.employee?.lastName ?? ""
          }`,
        };
      },
    );

    const summaryRow: ServiceExportData = {
      company: "",
      service: "",
      projectFromDate: "",
      projectToDate: "",
      officialDeadline: "",
      employee: "",
    };

    exportData.push(summaryRow);

    // Create an empty worksheet to start from scratch
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);

    // Add title and headers
    const headers = [
      `${this.services.length} service(s) to be generated for ${this.services[0]?.company?.name}`,
    ];
    const contentHeaders = [
      "Company",
      "Service",
      "Project From Date",
      "Project To Date",
      "Official Deadline",
      "Employee",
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
      { wch: 40 },
      { wch: 40 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 35 },
    ];

    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Services");

    XLSX.writeFile(workbook, `services-${new Date().toISOString()}.xlsx`);
  }

  onOpenEditModal(event: Event, service?: CompanyService) {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
      data: service,
    };

    const dialogRef = this.dialog.open(
      EditGenerateServiceModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        if (service != undefined) {
          service.staffAllocatedHours = result.staffAllocatedHours;
          service.employee = result.employee;
          console.log("Updated service:", service);
        }
      }
    });
  }
}
