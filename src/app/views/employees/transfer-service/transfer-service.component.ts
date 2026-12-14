import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { NgIf, CommonModule } from "@angular/common";
import { Component, ElementRef, inject, ViewChild } from "@angular/core";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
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
import { MatSelectChange, MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { endOfWeek, startOfToday, endOfMonth } from "date-fns";
import _ from "lodash";
import { Observable, startWith, map } from "rxjs";
import { timeAgo } from "../../../../app/common/date.format";
import { EventBusService } from "../../../../app/common/event-bus-service";
import { dateRangeValidator } from "../../../../app/common/validator";
import { Company } from "../../../../app/model/company";
import {
  CompanyService,
  Pagination,
} from "../../../../app/model/company-service";
import { Consultancy } from "../../../../app/model/consultancy";
import { Employee } from "../../../../app/model/employe";
import { Filter } from "../../../../app/model/filter";
import { Region } from "../../../../app/model/region";
import { Status } from "../../../../app/model/service";
import { ServiceCategory } from "../../../../app/model/service-category";
import { ServiceFilterRequest } from "../../../../app/model/service-filter-request";
import { toUser } from "../../../../app/model/user";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { RegionService } from "../../regions/region.service";
import { EmployeeService } from "../employee.service";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { SelectionModel } from "@angular/cdk/collections";
import { TransferServiceModalComponent } from "./transfer-service-modal/transfer-service-modal.component";

@Component({
  selector: "app-transfer-service",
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
  templateUrl: "./transfer-service.component.html",
  styleUrl: "./transfer-service.component.scss",
})
export class TransferServiceComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("categoryInput") categoryInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;
  employeeFilterForm: FormGroup;
  filterForm: FormGroup;
  isFilterPanelOpen = false;
  services: CompanyService[] = [];
  isLoading = false;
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
  selectedEmployee?: Employee | null;
  selection = new SelectionModel<any>(true, []);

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

    this.currentFilter = this.getCurrentFilterValues();

    this.employeeFilterForm = this.fb.group({
      employee: ["", Validators.required],
      regionInput: ["all"],
    });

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
    if (this.isSuperAdmin()) {
      this.loadRegions();
      this.getEmployeesBasedOnRegion(null);
    } else if (this.isAdmin()) {
      this.getEmployees();
    }

    this.employeeFilterForm = this.fb.group({
      employee: ["", Validators.required],
      regionInput: ["all"],
    });

    this.filterForm = this.fb.group(
      {
        categoryInput: [""],
        companyInput: [""],
        statusInput: [""],
        startDate: new FormControl(null),
        endDate: new FormControl(this.endDate),
        fromDate: new FormControl(null),
        toDate: new FormControl(null),
      },
      { validators: dateRangeValidator() },
    );
    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });

    this.currentFilter = this.getCurrentFilterValues();

    this.loadCompanies();
    this.getCategories();

    this.filteredStatuses = this.statusInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterStatuses(value)),
    );

    if (this.authService.getUser() != undefined) {
      this.getUserDetail();
    }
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

  getEmployees() {
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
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
    this.isLoading = true;
    if (!this.selectedEmployee?.id) {
      return;
    }
    this.companyService
      .getServicesToTransfer(this.currentFilter, this.pagination)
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
    let currentEmployee: string[] = [];
    if (this.selectedEmployee?.id) {
      currentEmployee.push(this.selectedEmployee?.id);
    }

    return {
      regions: this.isSuperAdmin() ? this.selectedRegions : undefined,
      employees: currentEmployee,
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
      companyInput: "",
      statusInput: "",
      startDate: null,
      endDate: null,
      employee: null,
      fromDate: null,
      toDate: null,
    });

    this.consultancyTitle = "";
    this.consultancy = null;
    this.selectedCompanies = [];
    this.selectedCategories = [];
    this.selectedStatuses = [];
    this.isForInReview = false;

    this.currentFilter = { ...this.filter };

    this.currentFilter = this.getCurrentFilterValues();
    this.serviceLabel = this.getServiceLabel();
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
  }

  clearFilterAndGetFetchServices() {
    this.clearFilter();
    this.getAppliedFilters();
    this.getServices();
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
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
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

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  onRegionChange() {
    const selectedValue = this.employeeFilterForm.get("regionInput")?.value;
    this.selectedEmployee = null;
    if (selectedValue && selectedValue === "all") {
      this.selectedRegions = [];
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.selectedRegions = [];
      this.selectedRegions?.push(selectedValue.id);
      this.getEmployeesBasedOnRegion(selectedValue.id);
    }
    this.selection.clear();
  }

  getEmployeesBasedOnRegion(regionId: number | null) {
    this.isLoadingEmployees = true;
    this.isLoading = true;
    this.employeeService.getAllEmployeesBasedOnRegion(regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];

        this.isLoadingEmployees = false;
        this.isLoading = false;
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.isLoadingEmployees = false;
        this.isLoading = false;
      },
    });
  }

  loadRegions() {
    this.isLoading = true;
    this.regionService.getRegions(this.regionPagination).subscribe({
      next: (regions) => {
        this.isLoading = false;
        this.regions = regions.data || [];
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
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
    if (!text) return text; // Return early if the text is empty or null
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

  onEmployeeChange(event: MatSelectChange) {
    this.selectedEmployee = event.value;
    this.currentFilter.employees = [];
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.selection.clear();
    this.currentFilter = this.getCurrentFilterValues();
    this.getServices();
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

  openConfirmDialog(): void {
    const companyServiceIds = this.selection.selected.map(
      (service) => service.id,
    );
    const dialogConfig: any = {
      width: `75vh`,
      data: {
        services: companyServiceIds,
        employee: this.selectedEmployee,
      },
    };

    let dialogRef = this.dialog.open(
      TransferServiceModalComponent,
      dialogConfig,
    );
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.selection.clear();
        this.pagination.currentPage = 1;
        this.pageIndex = 0;
        this.getServices();
      }
    });
  }
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-GB");
}
