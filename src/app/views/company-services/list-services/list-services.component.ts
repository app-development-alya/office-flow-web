import { NgIf, CommonModule } from "@angular/common";
import { Component, ElementRef, inject, ViewChild } from "@angular/core";
import { MatCardModule } from "@angular/material/card";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { CompanyService, Pagination } from "../../../model/company-service";
import { Employee } from "../../../model/employe";
import { ServiceFilterRequest } from "../../../model/service-filter-request";
import { CompanyManager } from "../../companies/company.manager";
import { EmployeeService } from "../../employees/employee.service";
import { MatExpansionModule } from "@angular/material/expansion";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from "@angular/forms";
import {
  map,
  Observable,
  startWith,
  Subject,
  Subscription,
  takeUntil,
} from "rxjs";
import { Company } from "../../../model/company";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
import _ from "lodash";
import { MatDialog } from "@angular/material/dialog";
import { AuthService } from "../../auth/auth.service";
import { toUser } from "../../../model/user";
import { Status } from "../../../model/service";
import { CompanyDocumentsComponent } from "../../companies/company-detail/documents/company-documents/company-documents.component";
import { dateRangeValidator } from "../../../common/validator";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { InvoiceComponent } from "../../invoice/invoice.component";
import { ServiceCategory } from "../../../model/service-category";
import { Router } from "@angular/router";
import { timeAgo } from "../../../common/date.format";
import { Region } from "../../../model/region";
import { RegionService } from "../../regions/region.service";
import { endOfWeek, startOfToday, endOfMonth } from "date-fns";
import { Filter } from "../../../model/filter";
import { MatTabsModule } from "@angular/material/tabs";
import * as XLSX from "xlsx";
import { Consultancy } from "../../../model/consultancy";
import { EventBusService } from "../../../../app/common/event-bus-service";
import {
  convertMinutesToTime,
  formatTimeFromString,
} from "../../../common/time";
import { Schedule } from "../../../model/schedule";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatButtonToggleModule } from "@angular/material/button-toggle";
import { round2 } from "../../../common/number.format";
import { MatCheckboxModule } from "@angular/material/checkbox";

@Component({
  selector: "app-list-services",
  standalone: true,
  imports: [
    NgIf,
    MatFormFieldModule,
    MatDatepickerModule,
    MatTableModule,
    MatInputModule,
    MatCardModule,
    NgbAlertModule,
    MatProgressBarModule,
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
    MatSlideToggleModule,
    MatButtonToggleModule,
    FormsModule,
    MatCheckboxModule,
  ],
  templateUrl: "./list-services.component.html",
  styleUrl: "./list-services.component.scss",
})
export class ListServicesComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("categoryInput") categoryInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;
  @ViewChild("searchInput") searchInput!: ElementRef<HTMLInputElement>;

  filterForm: FormGroup;
  isFilterPanelOpen = false;
  services: CompanyService[] = [];
  isLoading = false;
  isLoadingServices = false;
  displayedColumns: string[] = [
    "name",
    "client",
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
  selectedCompanies: Company[] = [];

  filter: ServiceFilterRequest;
  currentFilter: ServiceFilterRequest;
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

  serviceType: "all" | "assigned" | "unassigned" = "all";

  selectedRegions: number[] = [];

  consultancyTitle = "";
  consultancy?: Consultancy | null;
  isForInReview = false;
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
  private destroy$ = new Subject<void>();
  private servicesSub: Subscription | null = null;
  private unAssingedservicesSub: Subscription | null = null;
  excludeParticipants = false;
  skeletonRows = Array.from({ length: 10 });
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    private companyService: CompanyManager,
    private authService: AuthService,
    private regionService: RegionService,
    private eventBus: EventBusService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";

    if (history.state.companiesFromConsultancy) {
      this.consultancy = history.state.companiesFromConsultancy;
      this.selectedCompanies = this.consultancy?.companies ?? [];
      this.consultancyTitle = `for ${this.consultancy?.name}`;
    }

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
    if (history.state.company) {
      this.filter.companies?.push(history.state.company);
    }
    if (history.state.isEndingThisWeek) {
      this.endDate = endOfWeek(startOfToday());
      this.filter.isEndingThisWeek = history.state.isEndingThisWeek;
    }

    if (history.state.isEndingThisMonth) {
      this.endDate = endOfMonth(startOfToday());
      this.filter.isEndingThisMonth = history.state.isEndingThisMonth;
    }

    if (history.state.isEndingThisWeekWithStatus) {
      this.endDate = endOfWeek(startOfToday());
      this.filter.isEndingThisWeekWithStatus =
        history.state.isEndingThisWeekWithStatus;
    }

    if (history.state.isEndingThisMonthWithStatus) {
      this.endDate = endOfMonth(startOfToday());
      this.filter.isEndingThisMonthWithStatus =
        history.state.isEndingThisMonthWithStatus;
    }

    if (history.state.employee) {
      this.filter.employees?.push(history.state.employee);
    }
    if (history.state.categories) {
      this.filter.categories?.push(history.state.categories);
    }

    if (history.state.statuses) {
      this.selectedStatuses = history.state.statuses;
    }
    this.isForInReview = history.state.isForInReview ?? false;

    if (this.isSuperAdmin()) {
      this.loadRegions();
      this.getEmployeesBasedOnRegion(null);
    } else if (this.isAdmin()) {
      this.getEmployees();
    } else if (this.isAccountingAdmin()) {
      if (history.state.isFromHome) {
        this.filter.employees?.push(this.employeeId!);
      } else {
        this.getEmployees();
      }
    } else {
      this.filter.employees?.push(this.employeeId!);
    }

    this.filterForm = this.fb.group(
      {
        categoryInput: [""],
        employeeInput: [""],
        companyInput: [""],
        statusInput: [""],
        regionInput: ["all"],
        startDate: new FormControl(null),
        endDate: new FormControl(this.endDate),
        fromDate: new FormControl(null),
        toDate: new FormControl(null),
        showCancelled: [false],
      },
      { validators: dateRangeValidator() },
    );
    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });

    this.currentFilter = this.getCurrentFilterValues();

    this.loadCompanies();
    this.getCategories();
    this.getServices();

    this.filteredStatuses = this.statusInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterStatuses(value)),
    );

    if (this.authService.getUser() != undefined) {
      this.getUserDetail();
    }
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

  isAccountingAdmin(): boolean {
    return this.role?.toLowerCase() === "accountingadmin";
  }

  showInvoice(): boolean {
    return (
      this.role?.toLowerCase() !== "restrictedadmin" &&
      this.role?.toLowerCase() !== "restrictedemployee"
    );
  }

  isRestrictedEmployee(): boolean {
    return this.role?.toLowerCase() === "restrictedemployee";
  }

  getEmployees() {
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadCompanies() {
    this.companyService.getAllCompanies().subscribe({
      next: (companies) => {
        this.companies = companies.data || [];
        this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterCompanies(value)),
        );
        this.getAppliedFilters();
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
      },
    });
  }

  getCategories() {
    this.companyService.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.filteredCategories = this.categoryInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterCategories(value)),
        );
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  private _filterCompanies(value: string | Company): Company[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as Company).name.toLowerCase();
    } else {
      filterValue = "";
    }

    return this.companies.filter((company) =>
      company.name?.toLowerCase().includes(filterValue),
    );
  }

  selectCompany(event: MatAutocompleteSelectedEvent): void {
    const selectedCompany = this.companies.find(
      (company) => company.name.trim() === event.option.viewValue.trim(),
    );

    if (selectedCompany && !this.selectedCompanies.includes(selectedCompany)) {
      this.selectedCompanies.push(selectedCompany);
    }
    if (this.companyInput && this.companyInput.nativeElement) {
      this.companyInputControl.setValue("");
      this.companyInput.nativeElement.value = "";
      this.companyInput?.nativeElement.blur();
      this.companyInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeCompany(company: Company): void {
    this.companyInput?.nativeElement?.blur(); // event.stopImmediatePropagation();
    const index = this.selectedCompanies.indexOf(company);

    if (index >= 0) {
      this.selectedCompanies.splice(index, 1);
    }
    if (this.selectedCompanies.length <= 0) {
      this.currentFilter.companies = [];
    }
  }

  private _filterEmployees(value: string | Employee): Employee[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (
      typeof value === "object" &&
      value !== null &&
      "firstName" in value
    ) {
      filterValue = `${(value as Employee).firstName} ${
        (value as Employee).lastName
      }`.toLowerCase();
    } else {
      filterValue = "";
    }

    return this.employees.filter((employee) =>
      `${employee.firstName} ${employee.lastName}`
        .toLowerCase()
        .includes(filterValue),
    );
  }

  removeEmployee(employee: Employee): void {
    const index = this.selectedEmployees.indexOf(employee);

    if (index >= 0) {
      this.selectedEmployees.splice(index, 1);
    }
    this.currentFilter = this.getCurrentFilterValues();
    if (this.selectedEmployees.length <= 0) {
      this.currentFilter.employees = [];
    }
  }

  selectEmployee(event: MatAutocompleteSelectedEvent): void {
    const value = event.option.value;
    if (value === "ALL") {
      this.selectedEmployees = [...this.employees];
    } else {
      const selectedEmployee = this.employees.find(
        (employee) =>
          `${employee.firstName} ${employee.lastName}`.trim() ===
          event.option.viewValue.trim(),
      );
      if (
        selectedEmployee &&
        !this.selectedEmployees.includes(selectedEmployee)
      ) {
        this.selectedEmployees.push(selectedEmployee);
      }
    }

    if (this.employeeInput && this.employeeInput.nativeElement) {
      this.employeeInputControl.setValue("");
      this.employeeInput.nativeElement.value = "";
      this.employeeInput?.nativeElement.blur();
      this.employeeInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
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
      status.name?.toLowerCase().includes(filterValue),
    );
  }

  selectStatus(event: MatAutocompleteSelectedEvent): void {
    this.clearDashboardFilters();
    const selectedStatus = this.statuses.find(
      (status) =>
        status.name?.toLowerCase().trim() ===
        event.option.viewValue.toLowerCase().trim(),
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
    this.clearDashboardFilters();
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
    value: string | ServiceCategory,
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
      category.name?.toLowerCase().includes(filterValue),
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
      (category) => category.name.trim() === event.option.viewValue.trim(),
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
    this.servicesSub?.unsubscribe();
    this.isLoadingServices = true;
    this.servicesSub = this.companyService
      .getAllCompanyServices(
        this.currentFilter,
        this.pagination,
        this.isForInReview,
      )
      .pipe(
        takeUntil(this.destroy$), // ← cancels previous request when destroy$ emits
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
          this.isLoadingServices = false;
          this.serviceLabel = this.getServiceLabel();
        },
        error: (error) => {
          this.isLoadingServices = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
        complete: () => {
          this.servicesSub = null;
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
    if (this.serviceType === "unassigned") {
      this.getUnAssignedServices();
    } else {
      this.getServices();
    }
  }

  searchViaServiceNumber(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();
    this.searchTerm = filterValue;

    if (this.searchTerm.length >= 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.currentFilter.serviceNumber = filterValue;
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.currentFilter.serviceNumber = null;
    }

    if (this.serviceType === "unassigned") {
      this.getUnAssignedServices();
    } else {
      this.getServices();
    }
  }

  clearSearch(input: HTMLInputElement) {
    this.searchTerm = "";
    input.value = "";
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.currentFilter.serviceNumber = null;
    if (this.serviceType === "unassigned") {
      this.getUnAssignedServices();
    } else {
      this.getServices();
    }
  }

  getCurrentFilterValues(): ServiceFilterRequest {
    const employees = this.selectedEmployees
      .map((employee) => employee.id)
      .filter((id) => id !== undefined) as string[];

    const hasFullAccess =
      this.isAdmin() ||
      this.isSuperAdmin() ||
      (this.isAccountingAdmin() && !history.state.isFromHome);

    let currentEmployee: string[] = [];
    if (!hasFullAccess) {
      currentEmployee.push(this.employeeId!);
    }

    return {
      regions: this.isSuperAdmin() ? this.selectedRegions : undefined,
      employees: hasFullAccess ? employees : currentEmployee,
      startDate: this.filterForm?.get("startDate")?.value || null,
      endDate: this.filterForm?.get("endDate")?.value || null,
      companies: this.selectedCompanies
        .map((company) => company.id)
        .filter((id) => id !== undefined) as string[],
      statuses: this.selectedStatuses
        .map((status) => status.type)
        .filter((type) => type !== undefined) as string[],
      categories: this.selectedCategories
        .map((category) => category.id)
        .filter((id) => id !== undefined) as string[],
      isEndingThisWeek: this.filter.isEndingThisWeek,
      isEndingThisMonth: this.filter.isEndingThisMonth,
      isEndingThisWeekWithStatus: this.filter.isEndingThisWeekWithStatus,
      isEndingThisMonthWithStatus: this.filter.isEndingThisMonthWithStatus,
      fromDate: this.filterForm?.get("fromDate")?.value || null,
      toDate: this.filterForm?.get("toDate")?.value || null,
      showCancelled: this.filterForm?.get("showCancelled")?.value || false,
      showAssigned: this.serviceType === "assigned",
      excludeParticipants: this.excludeParticipants || false,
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
      employeeInput: "",
      companyInput: "",
      statusInput: "",
      startDate: null,
      endDate: null,
      employee: null,
      fromDate: null,
      toDate: null,
    });

    this.filterForm.patchValue({
      regionInput: "all",
    });

    this.consultancyTitle = "";
    this.consultancy = null;
    this.selectedCompanies = [];
    this.selectedCategories = [];
    this.selectedEmployees = [];
    this.selectedStatuses = [];
    this.selectedRegions = [];
    this.clearDashboardFilters();
    this.isForInReview = false;
    this.excludeParticipants = false;

    this.hiddenIds.clear();
    let currentEmployee: string[] = [];
    this.searchTerm = undefined;
    if (this.searchInput) {
      this.searchInput.nativeElement.value = "";
    }
    history.replaceState({ ...history.state, isFromHome: false }, "");
    this.currentFilter = { ...this.filter };
    this.currentFilter.employees = [];
    const hasFullAccess =
      this.isAdmin() ||
      this.isSuperAdmin() ||
      (this.isAccountingAdmin() && !history.state.isFromHome);

    if (!hasFullAccess) {
      currentEmployee.push(this.employeeId!);
      this.currentFilter.employees = currentEmployee;
    }

    if (this.isSuperAdmin()) {
      this.getEmployeesBasedOnRegion(null);
    }

    this.getAppliedFilters();
    this.serviceLabel = this.getServiceLabel();
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
  }

  clearFilterAndGetFetchServices() {
    this.clearFilter();
    if (this.serviceType === "unassigned") {
      this.getUnAssignedServices();
    } else {
      this.currentFilter.showAssigned = this.serviceType === "assigned";
      this.getServices();
    }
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

  clearHistoryState() {
    this.router.navigate([""], {
      state: {
        isFromCompanyDetails: false,
        isFromListServices: false,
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

  onOpenInvoices(event: Event, companyService: CompanyService) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      maxWidth: `${this.maxWidth}px`,
      height: `${this.maxHeight}px`,
      data: {
        companyServiceId: companyService.id,
        service: companyService.service,
        company: companyService.company,
      },
      panelClass: "custom-modal-class", // Optional: Add a custom class for further styling
    };

    this.dialog.open(InvoiceComponent, dialogConfig);
  }

  compareStartAndEndDates() {
    this.clearDashboardFilters();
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
    this.clearDashboardFilters();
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
    if (this.serviceType === "unassigned") {
      this.getUnAssignedServices();
    } else {
      this.getServices();
    }
  }

  getStatusOrDateColor(
    status: string | undefined,
    date: Date | string | undefined,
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

  onRegionChange() {
    const selectedValue = this.filterForm.get("regionInput")?.value;
    this.selectedEmployees = [];
    if (selectedValue && selectedValue === "all") {
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.getEmployeesBasedOnRegion(selectedValue.id);
    }
  }

  getEmployeesBasedOnRegion(regionId: number | null) {
    this.isLoadingEmployees = true;
    this.employeeService.getAllEmployeesBasedOnRegion(regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
        this.isLoadingEmployees = false;
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.isLoadingEmployees = false;
      },
    });
  }

  loadRegions() {
    this.regionService.getRegions(this.regionPagination).subscribe({
      next: (regions) => {
        this.regions = regions.data || [];
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  clearDashboardFilters() {
    this.filter.isEndingThisMonth = undefined;
    this.filter.isEndingThisWeek = undefined;
    this.filter.isEndingThisMonthWithStatus = undefined;
    this.filter.isEndingThisWeekWithStatus = undefined;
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

    if (this.currentFilter.regions && this.currentFilter.regions.length > 0) {
      let regionFilter: string[] = [];
      this.currentFilter.regions.forEach((regionId) => {
        const region = this.regions.find((reg) => reg.id === regionId);
        if (region) {
          regionFilter.push(region.name ?? "");
        }
      });
      let filter = { key: "Regions", value: regionFilter };
      this.appliedFilters.push(filter);
    }

    if (
      this.currentFilter.employees &&
      this.currentFilter.employees.length > 0
    ) {
      let employeeFilter: string[] = [];
      this.currentFilter.employees.forEach((employeeId) => {
        const employee = this.employees.find((emp) => emp.id === employeeId);
        if (employee) {
          employeeFilter.push(employee.firstName ?? "");
        }
      });
      if (employeeFilter.length > 0) {
        let filter = { key: "Employees", value: employeeFilter };
        this.appliedFilters.push(filter);
      }
    }

    if (this.selectedCompanies && this.selectedCompanies.length > 0) {
      let companyFilter: string[] = [];
      this.selectedCompanies.forEach((selectedCompany) => {
        const company = this.companies.find(
          (cmp) => cmp.id === selectedCompany.id,
        );
        if (company) {
          companyFilter.push(company.name ?? "");
        }
      });
      let filter = { key: "Companies", value: companyFilter };
      this.appliedFilters.push(filter);
    }

    return this.appliedFilters;
  }

  capitalizeFirstLetter(text: string): string {
    console.log("capitalizeFirstLetter", text);
    if (!text || text.length < 2) return text; // Return early if the text is empty or null
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }

  getServiceLabel(): string {
    const {
      isEndingThisWeek,
      isEndingThisWeekWithStatus,
      isEndingThisMonth,
      isEndingThisMonthWithStatus,
    } = this.filter;
    const totalRecords = this.pagination.totalRecords;

    if (isEndingThisWeek) {
      switch (isEndingThisWeekWithStatus) {
        case "TODO":
          return `${totalRecords} services for this week in To Do`;
        case "INPROGRESS":
          return `${totalRecords} services in progress for this week`;
        case "COMPLETED":
          return `${totalRecords} services completed so far for this week`;
        case "OVERDUE":
          return `${totalRecords} services overdue for this week`;
        default:
          return `${totalRecords} services ending this week`;
      }
    } else if (isEndingThisMonth) {
      switch (isEndingThisMonthWithStatus) {
        case "TODO":
          return `${totalRecords} services ending this month in To Do`;
        case "INPROGRESS":
          return `${totalRecords} services in progress ending this month`;
        case "COMPLETED":
          return `${totalRecords} completed services for this month`;
        case "OVERDUE":
          return `${totalRecords} services overdue for this month`;
        default:
          return `${totalRecords} services ending this month`;
      }
    } else {
      return this.getFilteredServiceLabel();
    }
  }

  getFilteredServiceLabel(): string {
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

  onFilterChange() {
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.selectedEmployees = [];
    this.currentFilter.employees = [];
    if (this.serviceType === "all") {
      this.currentFilter.showAssigned = false;
      this.getServices();
    } else if (this.serviceType === "assigned") {
      this.currentFilter.showAssigned = true;
      this.getServices();
    } else {
      this.currentFilter.showAssigned = undefined;
      this.getUnAssignedServices();
    }
  }

  getUnAssignedServices() {
    this.unAssingedservicesSub?.unsubscribe();
    this.isLoadingServices = true;
    this.unAssingedservicesSub = this.companyService
      .getUnAssignedCompanyServices(this.currentFilter, this.pagination)
      .pipe(
        takeUntil(this.destroy$), // ← cancels previous request when destroy$ emits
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
          this.isLoadingServices = false;
          this.serviceLabel = this.getServiceLabel();
        },
        error: (error) => {
          this.isLoadingServices = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
        complete: () => {
          this.unAssingedservicesSub = null;
        },
      });
  }

  showEmployeesFilter(): boolean {
    return this.isSuperAdmin() || this.isAdmin() || this.isAccountingAdmin();
  }

  showTab(): boolean {
    return this.isSuperAdmin() || this.isAdmin() || this.isAccountingAdmin();
  }

  getServicesAndExport() {
    if (this.serviceType === "unassigned") {
      this.getUnAssignedServicesAndExport();
    } else {
      this.getAllServicesAndExport();
    }
  }

  getAllServicesAndExport() {
    this.isLoading = true;
    let pagination: Pagination = {
      currentPage: 1,
      pageSize: 9999999,
    };

    this.companyService
      .getCompanyServicesWithSchedules(this.currentFilter, pagination)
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

  getUnAssignedServicesAndExport() {
    this.isLoading = true;
    let pagination: Pagination = {
      currentPage: 1,
      pageSize: 9999999,
    };

    this.companyService
      .getUnAssignedCompanyServices(this.currentFilter, pagination)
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
        staffAllocatedHours: formatTimeFromString(service.staffAllocatedHours),
        timeSpent: getTotalTimeSpend(service.schedules),
        cancelled: service.cancelled ? "Yes" : "No",
        totalProposalAmount: round2(service.totalProposalAmount),
        totalInvoicedAmount: round2(service.totalInvoicedAmount),
        creditNoteTotal: round2(service.totalCreditNoteAmount),
        paidAmount: round2(service.totalPaidAmount),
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
      staffAllocatedHours: "",
      timeSpend: "",
      cancelled: "",
      totalProposalAmount: "",
      totalInvoicedAmount: "",
      creditNoteTotal: "",
      paidAmount: "",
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
      "Staff Allocated Hours",
      "Time Spent",
      "Cancelled",
      "Proposal Amount",
      "Invoice Amount",
      "Credit note total",
      "Paid Amount",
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
      { wch: 25 },
      { wch: 25 },
      { wch: 10 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
    ];

    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Services");

    XLSX.writeFile(workbook, `services-${new Date().toISOString()}.xlsx`);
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

  ngOnDestroy() {
    this.servicesSub?.unsubscribe();
    this.unAssingedservicesSub?.unsubscribe();
    this.destroy$.next();
    this.destroy$.complete();
  }

  // Add this anywhere inside your component class (e.g. after removeEmployee)
  isEmployeeSelected(employee: Employee): boolean {
    return this.selectedEmployees.some((e) => e.id === employee.id);
  }

  isRowStriked(service: CompanyService): boolean {
    return service.cancelled ?? false; // Example condition
  }

  removeAppliedFilterValue(filterKey: string, displayValue: string): void {
    switch (filterKey) {
      case "Statuses": {
        const status = this.selectedStatuses.find(
          (s) => this.capitalizeFirstLetter(s.type ?? "") === displayValue,
        );
        if (status) this.removeStatus(status);
        break;
      }
      case "Categories": {
        const category = this.selectedCategories.find(
          (c) => c.name === displayValue,
        );
        if (category) this.removeCategory(category);
        break;
      }
      case "Employees": {
        const employee = this.selectedEmployees.find(
          (e) => e.firstName === displayValue,
        );
        if (employee) this.removeEmployee(employee);
        break;
      }
      case "Companies": {
        const company = this.selectedCompanies.find(
          (c) => c.name === displayValue,
        );
        if (company) this.removeCompany(company);
        break;
      }
      case "Regions": {
        const region = this.regions.find((r) => r.name === displayValue);
        if (region?.id !== undefined) {
          const idx = this.selectedRegions.indexOf(region.id);
          if (idx >= 0) this.selectedRegions.splice(idx, 1);
        }
        break;
      }
    }

    this.applyFilter(); // re-derives currentFilter, refreshes appliedFilters, refetches
  }

  trackById = (_: number, row: any) => row?.id ?? row;

  // Same status → colour mapping the old badge used (drives badge, left bar and progress fill)
  statusClass(service: any): string {
    switch (service?.status?.type) {
      case "TODO":
        return "status-todo";
      case "INPROGRESS":
        return "status-inprogress";
      case "COMPLETED":
        return "status-completed";
      default:
        return "";
    }
  }

  // 0–100 for the progress bar. Handles numbers and strings like "50%".
  phasePct(service: any): number {
    const n = parseFloat(String(service?.phase?.percentage ?? 0));
    return isNaN(n) ? 0 : Math.max(0, Math.min(100, n));
  }

  employeeName(e: any): string {
    return [e?.firstName, e?.lastName].filter(Boolean).join(" ");
  }

  hiddenIds = new Set<string>();

  get visibleServices(): CompanyService[] {
    return this.services.filter((s) => !s.id || !this.hiddenIds.has(s.id));
  }

  hideService(event: Event, service: CompanyService): void {
    event.stopPropagation(); // don't trigger onOpenModal (card click)
    if (service.id) this.hiddenIds.add(service.id);
  }

  showAllHidden(): void {
    this.hiddenIds.clear();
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
  officialDeadline?: string;
  employee?: string;
  status?: string;
  completion?: number | string;
  partnerAllocatedHours?: number | string;
  managerAllocatedHours?: number | string;
  staffAllocatedHours?: number | string;
  timeSpend?: string;
  cancelled?: string;
  totalInvoicedAmount?: number | string;
  totalProposalAmount?: number | string;
  creditNoteTotal?: number | string;
  paidAmount?: number | string;
}

export function getTotalTimeSpend(schedules?: Schedule[]): string {
  let timeSpend = "";
  const scheduleList: Schedule[] = schedules || [];
  const totalMinutes = scheduleList.reduce((acc, schedule) => {
    const timeInMinutes =
      typeof schedule.timeSpendInMinutes === "string"
        ? parseInt(schedule.timeSpendInMinutes, 10)
        : schedule.timeSpendInMinutes || 0;

    return acc + timeInMinutes;
  }, 0);

  timeSpend = convertMinutesToTime(totalMinutes);
  return timeSpend;
}
