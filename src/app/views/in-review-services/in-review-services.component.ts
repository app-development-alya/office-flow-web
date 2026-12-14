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
import { endOfWeek, startOfToday, endOfMonth } from "date-fns";
import _ from "lodash";
import { Observable, startWith, map } from "rxjs";
import { timeAgo } from "src/app/common/date.format";
import { EventBusService } from "src/app/common/event-bus-service";
import { dateRangeValidator } from "src/app/common/validator";
import { Company } from "src/app/model/company";
import { CompanyService, Pagination } from "src/app/model/company-service";
import { Consultancy } from "src/app/model/consultancy";
import { Employee } from "src/app/model/employe";
import { Filter } from "src/app/model/filter";
import { Region } from "src/app/model/region";
import { Status } from "src/app/model/service";
import { ServiceCategory } from "src/app/model/service-category";
import { ServiceFilterRequest } from "src/app/model/service-filter-request";
import { toUser } from "src/app/model/user";
import * as XLSX from "xlsx";
import { AuthService } from "../auth/auth.service";
import { CompanyDocumentsComponent } from "../companies/company-detail/documents/company-documents/company-documents.component";
import { CompanyManager } from "../companies/company.manager";
import { EmployeeService } from "../employees/employee.service";
import { RegionService } from "../regions/region.service";

@Component({
  selector: "app-in-review-services",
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
  templateUrl: "./in-review-services.component.html",
  styleUrl: "./in-review-services.component.scss",
})
export class InReviewServicesComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("categoryInput") categoryInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  filterForm: FormGroup;
  isFilterPanelOpen = false;
  services: CompanyService[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "number",
    "client",
    "name",
    "startdate",
    "enddate",
    "employee",
    "status",
    "completion",
    "updatedat",
    "actions",
  ];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];

  filter: ServiceFilterRequest;
  currentFilter: ServiceFilterRequest;

  categories: ServiceCategory[] = [];
  filteredCategories: Observable<ServiceCategory[]> = new Observable<
    ServiceCategory[]
  >();
  selectedCategories: ServiceCategory[] = [];

  statuses: Status[] = [
    { name: "MR Review", type: "mr review" },
    { name: "MR Correction", type: "mr correction" },
    { name: "PR Review", type: "pr review" },
    { name: "PR Correction", type: "pr correction" },
    { name: "Pending Approval", type: "pending approval" },
  ];

  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: Status[] = [];

  get categoryInputControl(): FormControl {
    return this.filterForm?.get("categoryInput") as FormControl;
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

  serviceTypes: string[] = ["All Services", "Unassigned Services"];
  selectedTab: "All Services" | "Unassigned Services" = "All Services";

  selectedRegions: number[] = [];

  consultancyTitle = "";
  consultancy?: Consultancy | null;
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private companyService: CompanyManager,
    private authService: AuthService,
    private eventBus: EventBusService
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";

    this.filter = {
      categories: [],
      employees: [],
      companies: [],
      startDate: null,
    };

    this.currentFilter = this.getCurrentFilterValues();

    this.filterForm = this.fb.group(
      {
        employeeInput: [""],
        companyInput: [""],
        startDate: new FormControl(null),
      },
      { validators: dateRangeValidator() }
    );

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
  }

  ngOnInit(): void {
    this.filterForm = this.fb.group(
      {
        categoryInput: [""],
        statusInput: [""],
        startDate: new FormControl(null),
        endDate: new FormControl(this.endDate),
        fromDate: new FormControl(null),
        toDate: new FormControl(null),
      },
      { validators: dateRangeValidator() }
    );

    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });

    this.currentFilter = this.getCurrentFilterValues();

    this.filteredStatuses = this.statusInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterStatuses(value))
    );

    if (this.authService.getUser() != undefined) {
      this.getUserDetail();
    }

    this.getServices();
    this.getCategories();
  }

  getCategories() {
    this.companyService.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.filteredCategories = this.categoryInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterCategories(value))
        );
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  private _filterStatuses(value: string | Status): Status[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "type" in value) {
      filterValue = (value as Status).name?.toLowerCase() || "";
    } else {
      filterValue = "";
    }
    return this.statuses.filter((status) =>
      status.name?.toLowerCase().includes(filterValue)
    );
  }

  selectStatus(event: MatAutocompleteSelectedEvent): void {
    const selectedStatus = this.statuses.find(
      (status) =>
        status.name?.toLowerCase().trim() ===
        event.option.viewValue.toLowerCase().trim()
    );

    if (selectedStatus && !this.selectedStatuses.includes(selectedStatus)) {
      this.selectedStatuses.push(selectedStatus);
    }
    if (this.statusInput && this.statusInput.nativeElement) {
      this.statusInputControl.setValue("");
      this.statusInput.nativeElement.value = "";
      this.statusInput?.nativeElement.blur();
      this.statusInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeStatus(status: Status): void {
    this.statusInput?.nativeElement?.blur(); // event.stopImmediatePropagation();
    const index = this.selectedStatuses.indexOf(status);

    if (index >= 0) {
      this.selectedStatuses.splice(index, 1);
    }
    if (this.selectedStatuses.length <= 0) {
      this.currentFilter.statuses = [];
    }
  }

  private _filterCategories(
    value: string | ServiceCategory
  ): ServiceCategory[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as ServiceCategory).name.toLowerCase();
    } else {
      filterValue = "";
    }

    return this.categories.filter((category) =>
      category.name?.toLowerCase().includes(filterValue)
    );
  }

  removeCategory(category: ServiceCategory): void {
    const index = this.selectedCategories.indexOf(category);

    if (index >= 0) {
      this.selectedCategories.splice(index, 1);
    }
    this.currentFilter = this.getCurrentFilterValues();
    if (this.selectedCategories.length <= 0) {
      this.currentFilter.employees = [];
    }
  }

  selectCategory(event: MatAutocompleteSelectedEvent): void {
    const selectedCategory = this.categories.find(
      (category) => category.name.trim() === event.option.viewValue.trim()
    );

    if (
      selectedCategory &&
      !this.selectedCategories.includes(selectedCategory)
    ) {
      this.selectedCategories.push(selectedCategory);
    }
    if (this.categoryInput && this.categoryInput.nativeElement) {
      this.categoryInputControl.setValue("");
      this.categoryInput.nativeElement.value = "";
      this.categoryInput?.nativeElement.blur();
      this.categoryInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getServices() {
    this.isLoading = true;
    this.companyService
      .getAllCompanyServicesForReviewAdmin(this.currentFilter, this.pagination)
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

  applyFilter() {
    this.isFilterPanelOpen = false;
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.currentFilter = this.getCurrentFilterValues();
    this.getAppliedFilters();
    this.serviceLabel = this.getServiceLabel();
    this.getServices();
  }

  getCurrentFilterValues(): ServiceFilterRequest {
    return {
      startDate: this.filterForm?.get("startDate")?.value || null,
      endDate: this.filterForm?.get("endDate")?.value || null,
      statuses: this.selectedStatuses
        .map((status) => status.type)
        .filter((type) => type !== undefined) as string[],
      categories: this.selectedCategories
        .map((category) => category.id)
        .filter((id) => id !== undefined) as string[],
      fromDate: this.filterForm?.get("fromDate")?.value || null,
      toDate: this.filterForm?.get("toDate")?.value || null,
    };
  }

  isFilterChanged(): boolean {
    if (this.filter.isEndingThisMonth || this.filter.isEndingThisWeek) {
      return false;
    } else return _.isEqual(this.currentFilter, this.filter);
  }

  clearFilter() {
    this.filterForm?.reset({
      categoryInput: "",
      statusInput: "",
      startDate: null,
      endDate: null,
      fromDate: null,
      toDate: null,
    });
    this.consultancyTitle = "";
    this.consultancy = null;
    this.selectedCategories = [];
    this.selectedStatuses = [];

    this.currentFilter = { ...this.filter };
    this.getAppliedFilters();
    this.serviceLabel = this.getServiceLabel();
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
  }

  clearFilterAndGetFetchServices() {
    this.clearFilter();
    this.getServices();
  }

  onOpenModal(companyService: CompanyService) {
    const url = `companies/${companyService.companyId}/service/${companyService.id}`;
    this.router.navigate([url], {
      state: {
        companyService: companyService,
        isFromInReviewServices: true,
      },
    });
  }

  clearHistoryState() {
    this.router.navigate([""], {
      state: {
        isFromCompanyDetails: false,
        isFromInReviewServices: false,
        isFromCompanyInvoices: false,
        isFromInvoices: false,
      },
    });
  }

  getUserDetail() {
    this.authService.getUserDetail().subscribe({
      next: (response) => {
        const currentUser = this.authService.getUser();
        if (currentUser) {
          const user = toUser(response);
          currentUser.role = user.role;
          currentUser.employeeId = user.employeeId ?? "-1";
          this.authService.clearUser();
          this.authService.saveUser(currentUser);
          if (this.role !== user.role?.toLowerCase()) {
            this.eventBus.emit({
              type: "UPDATE_NAV_ITEMS",
            });
          }
        }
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
    status: string | undefined,
    date: Date | string | undefined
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

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  getAppliedFilters(): Filter[] {
    this.appliedFilters = [];
    if (this.currentFilter.statuses && this.currentFilter.statuses.length > 0) {
      let statusFilter: string[] = [];
      this.currentFilter.statuses.forEach((status) => {
        statusFilter.push(this.capitalizeFirstLetter(status));
      });
      let filter = { key: "Statuses", value: statusFilter };
      this.appliedFilters.push(filter);
    }

    if (
      this.currentFilter.categories &&
      this.currentFilter.categories.length > 0
    ) {
      let categoryFilter: string[] = [];
      this.currentFilter.categories.forEach((categoryId) => {
        const category = this.categories.find((cat) => cat.id === categoryId);
        if (category) {
          categoryFilter.push(category.name ?? "");
        }
      });
      let filter = { key: "Categories", value: categoryFilter };
      this.appliedFilters.push(filter);
    }

    return this.appliedFilters;
  }

  capitalizeFirstLetter(text: string): string {
    if (!text) return text; // Return early if the text is empty or null
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }

  getServiceLabel(): string {
    const { startDate, endDate } = this.currentFilter;
    const totalRecords = this.pagination.totalRecords;

    if (startDate && endDate) {
      return `${totalRecords} services between ${formatDate(
        startDate
      )} and ${formatDate(endDate)}`;
    } else if (startDate) {
      return `${totalRecords} services starting ${formatDate(startDate)}`;
    } else if (endDate) {
      return `${totalRecords} services ending ${formatDate(endDate)}`;
    }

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
      .getAllCompanyServicesForReviewAdmin(this.currentFilter, pagination)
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

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-GB");
}

export interface ServiceExportData {
  number?: string;
  company?: string;
  service?: string;
  workStartDate?: string;
  workEndDate?: string;
  projectFromDate?: string;
  projectToDate?: string;
  employee?: string;
  status?: string;
  completion?: number | string;
}
