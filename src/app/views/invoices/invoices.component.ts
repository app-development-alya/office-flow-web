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
import { Pagination } from "../../model/company-service";
import { Employee } from "../../model/employe";
import { InvoiceFilterRequest } from "../../model/invoice-filter-request";
import { CompanyManager } from "../companies/company.manager";
import { EmployeeService } from "../employees/employee.service";
import { MatExpansionModule } from "@angular/material/expansion";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import {
  FormBuilder,
  FormControl,
  FormGroup,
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
import { Company } from "../../model/company";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
import _ from "lodash";
import { MatDialog } from "@angular/material/dialog";
import { AuthService } from "../auth/auth.service";
import { toUser } from "../../model/user";
import { Service, Status } from "../../model/service";
import { dateRangeValidator } from "../../../app/common/validator";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { Invoice, InvoiceDetail } from "../../model/invoice";
import { Filter } from "../../model/filter";
import * as XLSX from "xlsx";
import {
  endOfDay,
  endOfToday,
  startOfDay,
  startOfToday,
  subDays,
} from "date-fns";
import { Router } from "@angular/router";
import { formatDate } from "../company-services/list-services/list-services.component";
import { Consultancy } from "../../model/consultancy";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { EventBusService } from "../../../app/common/event-bus-service";
import { Region } from "../../../app/model/region";
import { RegionService } from "../regions/region.service";
import { AiChatComponent } from "../ai-chat/ai-chat.component";
import { ServiceCategory } from "../../model/service-category";
import { AiFeaturesService } from "../../common/services/ai-features.service";

@Component({
  selector: "app-list-services",
  standalone: true,
  imports: [
    NgIf,
    MatFormFieldModule,
    MatDatepickerModule,
    MatTableModule,
    CommonModule,
    MatInputModule,
    NgbAlertModule,
    MatProgressBarModule,
    MatIcon,
    MatExpansionModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatButtonModule,
    MatIconModule,
    ReactiveFormsModule,
    CommonModule,
    MatAutocompleteModule,
    MatPaginatorModule,
    MatCardModule,
    MatSelectModule,
    MatGridListModule,
    MatChipsModule,
    MatSlideToggleModule,
    AiChatComponent,
  ],
  templateUrl: "./invoices.component.html",
  styleUrl: "./invoices.component.scss",
})
export class InvoicesComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;
  @ViewChild("searchInput") searchInput!: ElementRef<HTMLInputElement>;
  @ViewChild("aiChat") aiChat!: AiChatComponent;
  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("serviceInput") serviceInput?: ElementRef<HTMLInputElement>;

  filterForm: FormGroup;
  isFilterPanelOpen = false;
  invoices: InvoiceDetail[] = [];
  missingInvoices: string[] = [];
  isLoading = false;
  isLoadingInvoices = false;
  displayedColumns: string[] = [
    "client",
    "invoicedate",
    "employee",
    "contractamount",
    "vat",
    "total",
    "creditnote",
    "paidamount",
    "balance",
    "paid",
    "actions",
  ];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedCompanies: Company[] = [];

  filter: InvoiceFilterRequest;
  currentFilter: InvoiceFilterRequest;
  companies: Company[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();

  employees: Employee[] = [];
  filteredEmployees: Observable<Employee[]> = new Observable<Employee[]>();
  selectedEmployees: Employee[] = [];

  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: Status[] = [];
  isEndingThisWeek?: boolean = false;
  isEndingThisMonth?: boolean = false;
  totalInvoiceAmount: number = 0;
  totalPaidAmount: number = 0;
  totalCreditNoteAmount: number = 0;

  get companyInputControl(): FormControl {
    return this.filterForm?.get("companyInput") as FormControl;
  }

  get employeeInputControl(): FormControl {
    return this.filterForm?.get("employeeInput") as FormControl;
  }

  dialog = inject(MatDialog);
  /** Which AI features to show: none until a super admin sets up AI */
  readonly aiFeatures = inject(AiFeaturesService);
  role: string | null = null;
  employeeId: string | null = null;
  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 999999,
  };

  pageIndex = 0;

  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;

  isSidebarOpen: boolean = false;
  appliedFilters: Filter[] = [];

  invoiceLabel?: string | null = null;
  showView: boolean = true;
  consultancyTitle = "";
  consultancy?: Consultancy | null;
  regions: Region[] = [];
  selectedRegions: number[] = [];

  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 99999,
  };

  searchTerm?: string;
  private destroy$ = new Subject<void>();
  private invoicesSub: Subscription | null = null;
  statuses: Status[] = [
    { name: "To Do", type: "TODO" },
    { name: "In Progress", type: "INPROGRESS" },
    { name: "Completed", type: "COMPLETED" },
  ];

  get statusInputControl(): FormControl {
    return this.filterForm?.get("statusInput") as FormControl;
  }

  get serviceInputControl(): FormControl {
    return this.filterForm?.get("serviceInput") as FormControl;
  }

  skeletonRows = Array.from({ length: 10 });
  private readonly BALANCE_EPSILON = 1;

  categories: ServiceCategory[] = [];
  services: Service[] = [];
  filteredServices: Observable<Service[]> = new Observable<Service[]>();
  selectedServices: Service[] = [];
  private pendingServiceNames: string[] = [];

  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private employeeService: EmployeeService,
    private companyService: CompanyManager,
    private authService: AuthService,
    private router: Router,
    private eventBus: EventBusService,
    private regionService: RegionService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId || null;

    if (history.state.companiesFromConsultancy) {
      this.consultancy = history.state.companiesFromConsultancy;
      this.selectedCompanies = this.consultancy?.companies ?? [];
      this.consultancyTitle = `FOR ${this.consultancy?.name}`;
    }

    this.filter = {
      paid: null,
      categories: [],
      employees: [],
      companies: [],
      fromDate: subDays(startOfToday(), 30).toISOString(),
      toDate: endOfToday().toISOString(),
      isWithCreditNotes: false,
    };

    this.currentFilter = this.getCurrentFilterValues();

    this.filterForm = this.fb.group(
      {
        status: null,
        employeeInput: [""],
        companyInput: [""],
        regionInput: ["all"],
        fromDate: new FormControl(null),
        toDate: new FormControl(null),
        isWithCreditNotes: [false],
        statusInput: [""],
        categories: new FormControl([]),
        serviceInput: [""],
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
    const nav = this.router.getCurrentNavigation();
    const preFilter =
      nav?.extras?.state?.["preFilter"] ?? history.state?.["preFilter"];

    this.filterForm = this.fb.group(
      {
        employeeInput: [""],
        companyInput: [""],
        regionInput: ["all"],
        status: null,
        fromDate: new FormControl(subDays(startOfToday(), 30)),
        toDate: new FormControl(endOfToday()),
        isWithCreditNotes: [false],
        statusInput: [""],
        categories: new FormControl([]),
        serviceInput: [""],
      },
      { validators: dateRangeValidator() },
    );

    if (preFilter) {
      if (preFilter.fromDate) {
        this.filterForm.patchValue({ fromDate: new Date(preFilter.fromDate) });
      }
      if (preFilter.toDate) {
        this.filterForm.patchValue({ toDate: new Date(preFilter.toDate) });
      }
      if (preFilter.employees) {
        this.selectedEmployees = preFilter.employees;
      }

      if (preFilter.paid != undefined) {
        this.filterForm.patchValue({ status: preFilter.paid });
      }

      if (preFilter.categories?.length) {
        this.filterForm.patchValue({ categories: preFilter.categories });
      }

      if (preFilter.services?.length) {
        this.pendingServiceNames = preFilter.services as string[];
        this.isLoadingInvoices = true;
      }
    }

    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });

    this.currentFilter = this.getCurrentFilterValues();

    this.loadCompanies();
    if (!this.pendingServiceNames.length) {
      this.getInvoices();
    }

    this.getMissingInvoicesNumbers();
    this.loadCategories();
    this.loadServices();

    if (this.authService.getUser() != undefined) {
      this.getUserDetail();
    }
    this.invoiceLabel = this.getInvoiceLabel();

    if (this.isSuperAdmin()) {
      this.loadRegions();
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.getEmployees();
    }

    this.filteredStatuses = this.statusInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterStatuses(value)),
    );
  }

  isEmployee(): boolean {
    return (
      this.role?.toLowerCase() === "employee" && this.employeeId !== undefined
    );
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

    if (this.employeeInput && this.employeeInput.nativeElement) {
      this.employeeInputControl.setValue("");
      this.employeeInput.nativeElement.value = "";
      this.employeeInput?.nativeElement.blur();
      this.employeeInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getInvoices() {
    this.invoicesSub?.unsubscribe();
    this.isLoadingInvoices = true;
    this.invoicesSub = this.companyManager
      .fetchAllInvoices(this.currentFilter, this.pagination)
      .pipe(
        takeUntil(this.destroy$), // ← cancels previous request when destroy$ emits
      )
      .subscribe({
        next: (invoices) => {
          this.invoices = invoices.data || [];
          this.pagination = invoices.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.totalInvoiceAmount =
            parseFloat(invoices.totalInvoiceAmount as any) || 0;
          this.totalPaidAmount =
            parseFloat(invoices.totalPaidAmount as any) || 0;
          this.totalCreditNoteAmount =
            parseFloat(invoices.totalCreditNoteAmount as any) || 0;
          this.isLoadingInvoices = false;
          this.invoiceLabel = this.getInvoiceLabel();
        },
        error: (error) => {
          this.isLoadingInvoices = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
        complete: () => {
          this.invoicesSub = null;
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
    const isWithCreditNotes =
      this.filterForm.get("isWithCreditNotes")?.value ?? false;
    this.currentFilter.isWithCreditNotes = isWithCreditNotes;

    this.getAppliedFilters();
    this.getInvoices();
    this.invoiceLabel = this.getInvoiceLabel();
    this.getMissingInvoicesNumbers();
  }

  getCurrentFilterValues(): InvoiceFilterRequest {
    const employees = this.selectedEmployees
      .map((employee) => employee.id)
      .filter((id) => id !== undefined) as string[];
    return {
      regions: this.isSuperAdmin() ? this.selectedRegions : undefined,
      categories: this.filterForm?.get("categories")?.value || [],
      services: this.selectedServices
        .map((service) => service.id)
        .filter((id) => id !== undefined) as string[],
      paid: this.filterForm?.get("status")?.value ?? null,
      employees: employees,
      fromDate: this.filterForm?.get("fromDate")?.value || null,
      toDate: this.filterForm?.get("toDate")?.value || null,
      companies: this.selectedCompanies
        .map((company) => company.id)
        .filter((id) => id !== undefined) as string[],
      serviceStatuses: this.selectedStatuses
        .map((status) => status.type)
        .filter((type) => type !== undefined) as string[],
    };
  }

  isFilterChanged(): boolean {
    return _.isEqual(this.currentFilter, this.filter);
  }

  clearFilter() {
    this.filterForm?.reset({
      status: null,
      employeeInput: "",
      companyInput: "",
      statusInput: "",
      fromDate: null,
      toDate: null,
      employee: null,
      isWithCreditNotes: false,
      serviceInput: [""],
      categories: [],
    });

    this.filterForm.patchValue({
      regionInput: "all",
    });

    this.consultancyTitle = "";
    this.consultancy = null;
    this.selectedCompanies = [];
    this.selectedRegions = [];
    this.selectedEmployees = [];
    this.selectedStatuses = [];
    this.selectedServices = [];

    this.searchTerm = undefined;
    if (this.searchInput) {
      this.searchInput.nativeElement.value = "";
    }
    this.currentFilter = this.filter;
    this.getAppliedFilters();
    this.getInvoices();
    this.getMissingInvoicesNumbers();
    this.invoiceLabel = this.getInvoiceLabel();
    if (this.isSuperAdmin()) {
      this.getEmployeesBasedOnRegion(null);
    }
  }

  getUserDetail() {
    this.authService.getUserDetail().subscribe({
      next: (response) => {
        const currentUser = this.authService.getUser();
        if (currentUser) {
          const user = toUser(response);
          currentUser.role = user.role;
          currentUser.employeeId = user.employeeId;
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

  onOpenInvoices(event: Event, invoiceDetail: InvoiceDetail) {
    event.stopImmediatePropagation();
    const url = `companies/${invoiceDetail.company?.id}/invoice/${invoiceDetail?.companyServiceId}`;
    this.router.navigate([url], {
      state: {
        invoice: invoiceDetail,
        isFromInvoices: true,
      },
    });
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
    this.getInvoices();
  }

  getStatusColor(invoice: InvoiceDetail | undefined): string | undefined {
    if (!invoice) return undefined;

    switch (this.getPaidOutcome(invoice)) {
      case "yes":
        return "green";
      case "partial":
        return "orange";
      case "no":
        return "red";
    }
  }

  onStatusChange(event: any): void {
    this.currentFilter = this.getCurrentFilterValues();
  }

  getInvoiceNumber(invoice: Invoice): string {
    if (!invoice.details || invoice.details.length === 0) {
      return ""; // Return an empty string if there are no details
    }

    return invoice.details.map((detail) => detail.invoiceNumber).join(", ");
  }

  getAppliedFilters(): Filter[] {
    this.appliedFilters = [];
    let statusFilter: string[] = [];
    if (
      this.currentFilter.paid !== null &&
      this.currentFilter.paid !== undefined
    ) {
      switch (this.currentFilter.paid) {
        case 0:
          statusFilter.push("Unpaid");
          break;
        case 1:
          statusFilter.push("Paid");
          break;
        case 2:
          statusFilter.push("Unpaid");
          break;
        default:
          break;
      }

      let filter = { key: "Statuses", value: statusFilter };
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
      let filter = { key: "Employees", value: employeeFilter };
      this.appliedFilters.push(filter);
    }

    if (this.selectedCompanies && this.selectedCompanies.length > 0) {
      let companyFilter: string[] = [];
      this.selectedCompanies?.forEach((selectedCompany) => {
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
    if (
      this.currentFilter.categories &&
      this.currentFilter.categories.length > 0
    ) {
      const categoryFilter = this.currentFilter.categories
        .map((id) => this.categories.find((cat) => cat.id === id)?.name)
        .filter((name): name is string => !!name);
      if (categoryFilter.length > 0) {
        this.appliedFilters.push({ key: "Categories", value: categoryFilter });
      }
    }

    if (this.currentFilter.services && this.currentFilter.services.length > 0) {
      const serviceFilter = this.currentFilter.services
        .map((id) => this.services.find((svc) => svc.id === id)?.name)
        .filter((name): name is string => !!name);
      if (serviceFilter.length > 0) {
        this.appliedFilters.push({ key: "Services", value: serviceFilter });
      }
    }
    return this.appliedFilters;
  }

  getInvoiceLabel(): string {
    const { fromDate, toDate } = this.currentFilter;
    const totalRecords = this.pagination.totalRecords;
    if (fromDate && toDate) {
      return `${totalRecords} invoices between ${formatDate(
        fromDate,
      )} and ${formatDate(toDate)}`;
    } else if (fromDate) {
      return `${totalRecords} invoices from ${formatDate(fromDate)}`;
    } else if (toDate) {
      return `${totalRecords} invoices till ${formatDate(toDate)}`;
    }

    return `${totalRecords} invoices`;
  }

  getAllInvoiceAndExport() {
    this.isLoading = true;
    let pagination: Pagination = { ...this.pagination, pageSize: 9999999 };
    pagination.currentPage = 1;
    this.companyManager
      .fetchAllInvoices(this.currentFilter, pagination)
      .subscribe({
        next: (invoices) => {
          this.isLoading = false;
          this.exportToExcel(invoices.data || []);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  exportToExcel(invoices: InvoiceDetail[]) {
    // ─── Prepare data (same as before) ───────────────────────────────────────
    const exportData: InvoiceExportData[] = invoices.map(
      (invoice: InvoiceDetail) => {
        const paidAmount = Number(invoice.paidAmount ?? 0);
        const creditNote = Number(invoice.creditNoteTotal ?? 0);
        const total = Number(invoice.total ?? 0);
        const balance = total - (paidAmount + creditNote);

        return {
          company: invoice.company?.name ?? "",
          serviceNumber: invoice.serviceNumber ?? "",
          service: invoice.service?.name ?? "",
          serviceStatusName: invoice.serviceStatusName,
          invoiceNumbers: invoice.invoiceNumber ?? "",
          invoiceDate: invoice.invoiceDate
            ? formatDate(invoice.invoiceDate)
            : "",
          invoiceMonth: invoice.invoiceDate
            ? formatMonthYear(invoice.invoiceDate)
            : "",
          contactEmail: invoice.company?.email ?? "",
          contactPhone: invoice.company?.phoneNumber ?? "",
          employee:
            `${invoice.employee?.firstName ?? ""} ${invoice.employee?.lastName ?? ""}`.trim(),
          preparedBy: invoice.preparedBy ?? "",
          grossAmount: Number(invoice.gross ?? 0),
          vat: Number(invoice.vat ?? 0),
          total: total,
          creditNote: creditNote,
          paid: paidAmount,
          balance: balance,
        };
      },
    );

    const totalInvoiceAmount = this.totalInvoiceAmount ?? 0;
    const totalPaidAmount = this.totalPaidAmount ?? 0;
    const totalCreditNoteAmount = this.totalCreditNoteAmount ?? 0;
    const balanceAmount =
      totalInvoiceAmount - (totalPaidAmount + totalCreditNoteAmount);

    // ─── Worksheet setup ─────────────────────────────────────────────────────
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);

    // Title
    const title = [`${this.getInvoiceLabel()}`];
    XLSX.utils.sheet_add_aoa(worksheet, [title], { origin: "A1" });

    // Headers (row 2)
    const contentHeaders = [
      "Company",
      "SR Number",
      "Service",
      "Service Status",
      "Invoice Number",
      "Invoice Date",
      "Invoice Month",
      "Contact Email",
      "Contact Phone",
      "Employee",
      "Prepared By",
      "Gross Amount",
      "VAT (%)",
      "Total",
      "Credit Note",
      "Paid",
      "Balance",
    ];
    XLSX.utils.sheet_add_aoa(worksheet, [contentHeaders], { origin: "A2" });

    // ── Add ONLY invoice rows first (A3 onwards) ─────────────────────────────
    if (exportData.length > 0) {
      XLSX.utils.sheet_add_json(worksheet, exportData, {
        origin: "A3",
        skipHeader: true,
      });
    }

    // ── Manually add summary row (last row) ──────────────────────────────────
    const summaryRowIndex = exportData.length > 0 ? exportData.length + 3 : 3;

    const summaryValues = [
      "", // Company
      "", // Service Number
      "", // Service
      "", // Service Status
      "", // Invoice Number(S)
      "", // Invoice Date
      "", // Invoice Month
      "", // Contact Email
      "", // Contact Phone
      "", // Employee
      "", // Prepared By
      "", // Gross Amount (empty or can be total gross if you have it)
      "", // VAT (%)
      totalInvoiceAmount, // Total
      totalCreditNoteAmount, // Credit Note
      totalPaidAmount, // Paid
      balanceAmount, // Balance
    ];

    XLSX.utils.sheet_add_aoa(worksheet, [summaryValues], {
      origin: `A${summaryRowIndex}`,
    });

    // Optional: make summary row bold
    for (let c = 0; c < contentHeaders.length; c++) {
      const cell =
        worksheet[XLSX.utils.encode_cell({ r: summaryRowIndex - 1, c })];
      if (cell) {
        cell.s = {
          font: { bold: true },
          alignment: { horizontal: c >= 10 ? "right" : "left" },
        };
      }
    }

    // ── Merge title row ──────────────────────────────────────────────────────
    const lastColumnIndex = contentHeaders.length - 1;
    worksheet["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: lastColumnIndex } },
    ];

    // ── Number formatting for all numeric columns (from row 3 to end) ────────
    const numberFormat = "#,##0.00";
    for (let r = 2; r < exportData.length + 3; r++) {
      // 0-based → start from row 3 (index 2)
      for (let c = 8; c <= lastColumnIndex; c++) {
        // Gross Amount = col 8
        const cellAddress = XLSX.utils.encode_cell({ r, c });
        const cell = worksheet[cellAddress];
        if (cell && typeof cell.v === "number") {
          cell.t = "n";
          cell.z = numberFormat;
          cell.s = {
            ...cell.s,
            alignment: { horizontal: "right" },
          };
        }
      }
    }

    // ── Column widths ────────────────────────────────────────────────────────
    worksheet["!cols"] = [
      { wch: 50 },
      { wch: 15 },
      { wch: 35 },
      { wch: 15 },
      { wch: 25 },
      { wch: 15 },
      { wch: 20 },
      { wch: 30 },
      { wch: 15 },
      { wch: 25 },
      { wch: 25 },
      { wch: 15 },
      { wch: 12 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
    ];

    // ── Create & save file ───────────────────────────────────────────────────
    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Invoices");

    XLSX.writeFile(
      workbook,
      `invoices-${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
  }

  getMissingInvoicesNumbers() {
    this.companyManager.getMissingInvoices(this.currentFilter).subscribe({
      next: (invoices) => {
        this.missingInvoices = invoices || [];
      },
      error: (error) => {
        this.missingInvoices = [];
      },
    });
  }

  getInvoiceNumbers(): string {
    return this.missingInvoices
      .map((invoiceNumbers) => `${invoiceNumbers}`)
      .join(", ");
  }

  closeView() {
    this.showView = false;
  }

  showMissingInvoicesCount(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "accountingadmin"
    );
  }

  isAdmin(): boolean {
    return this.role?.toLowerCase() === "admin";
  }

  downloadFile(event: Event, invoiceDetail: InvoiceDetail): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager
      .fetchInvoiceUrl(
        invoiceDetail.companyServiceId,
        invoiceDetail.invoiceId,
        invoiceDetail.id,
      )
      .subscribe({
        next: (url) => {
          this.isLoading = false;
          this.downloadFileFromURL(url.url);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  downloadFileFromURL(url: string) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.click();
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

  getBalanceAmount(invoice: InvoiceDetail): number {
    const paidAmount = parseFloat(invoice.paidAmount as string) || 0;
    const creditNote = parseFloat(invoice.creditNoteTotal as string) || 0;
    const total = parseFloat(invoice.total as string) || 0;

    const balance = total - (paidAmount + creditNote);
    return balance;
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() === "superadmin";
  }

  isAccountingAdmin(): boolean {
    return this.role?.toLowerCase() === "accountingadmin";
  }

  isProAdmin(): boolean {
    return this.role?.toLowerCase() === "proadmin";
  }

  onRegionChange() {
    const selectedValue = this.filterForm.get("regionInput")?.value;
    this.selectedEmployees = [];
    if (selectedValue && selectedValue === "all") {
      this.selectedRegions = [];
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.selectedRegions = [];
      this.selectedRegions?.push(selectedValue.id);
      this.getEmployeesBasedOnRegion(selectedValue.id);
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  getEmployeesBasedOnRegion(regionId: number | null) {
    this.isLoading = true;
    this.employeeService.getAllEmployeesBasedOnRegion(regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
        this.isLoading = false;
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.isLoading = false;
      },
    });
  }

  getEmployees() {
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
        this.currentFilter = this.getCurrentFilterValues();
        this.getInvoices();
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.currentFilter = this.getCurrentFilterValues();
        this.getInvoices();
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

  searchViaServiceNumber(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();
    this.searchTerm = filterValue;

    if (this.searchTerm.length >= 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.currentFilter.invoiceNumber = filterValue;
      this.currentFilter.fromDate = null;
      this.currentFilter.toDate = null;
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.currentFilter.invoiceNumber = null;
    }
    this.getInvoices();
  }

  clearSearch(input: HTMLInputElement) {
    this.searchTerm = "";
    input.value = "";
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.currentFilter.invoiceNumber = null;
    this.getInvoices();
  }

  ngOnDestroy() {
    this.invoicesSub?.unsubscribe();
    this.destroy$.next();
    this.destroy$.complete();
  }

  getContextForAI() {
    return {
      currentFilter: this.currentFilter,
      totalInvoices: this.invoices.length,
      totalRevenue: this.totalInvoiceAmount,
      // add more context if useful
    };
  }

  selectStatus(event: MatAutocompleteSelectedEvent): void {
    // this.clearDashboardFilters();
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
    // this.clearDashboardFilters();
    this.statusInput?.nativeElement?.blur(); // event.stopImmediatePropagation();
    const index = this.selectedStatuses.indexOf(status);

    if (index >= 0) {
      this.selectedStatuses.splice(index, 1);
    }
    if (this.selectedStatuses.length <= 0) {
      this.currentFilter.serviceStatuses = [];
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

  private getPaymentStatus(
    invoice: InvoiceDetail | undefined,
  ): "paid" | "partial" | "unpaid" | "credited" {
    if (!invoice) return "unpaid";

    const paidAmount = parseFloat(invoice.paidAmount as string) || 0;
    const creditNoteAmount = parseFloat(invoice.creditNoteTotal as string) || 0;
    const balance = this.getBalanceAmount(invoice);

    const isSettled = balance <= this.BALANCE_EPSILON;

    if (isSettled) {
      // Zero balance but no cash ever received — closed purely via write-off
      if (paidAmount <= this.BALANCE_EPSILON && creditNoteAmount > 0) {
        return "credited";
      }
      // Zero balance and at least some cash came in (pure cash, or
      // partial cash + credit note together closing it out) — Paid
      return "paid";
    }

    // Balance remains, but something has already been applied
    if (
      paidAmount > this.BALANCE_EPSILON ||
      creditNoteAmount > this.BALANCE_EPSILON
    ) {
      return "partial";
    }

    return "unpaid";
  }

  getStatusClass(invoice: InvoiceDetail | undefined): string {
    switch (this.getPaidOutcome(invoice)) {
      case "yes":
        return "status-completed"; // Green
      case "partial":
        return "status-inprogress"; // Orange
      case "no":
        return "status-overdue"; // Red
    }
  }

  getStatusLabel(invoice: InvoiceDetail | undefined): string {
    const outcome = this.getPaidOutcome(invoice);
    const text =
      outcome === "yes" ? "Yes" : outcome === "partial" ? "Partial" : "No";

    return this.hasCreditNote(invoice) ? `CN issued / ${text}` : text;
  }

  private hasCreditNote(invoice: InvoiceDetail | undefined): boolean {
    if (!invoice) return false;
    const creditNoteAmount = parseFloat(invoice.creditNoteTotal as string) || 0;
    return creditNoteAmount > this.BALANCE_EPSILON;
  }

  private getPaidOutcome(
    invoice: InvoiceDetail | undefined,
  ): "yes" | "partial" | "no" {
    const status = this.getPaymentStatus(invoice);

    switch (status) {
      case "paid":
      case "credited":
        return "yes"; // balance fully settled
      case "unpaid":
        return "no";
      case "partial": {
        // With a CN, only cash received counts as "Partial"; CN alone is "No"
        if (this.hasCreditNote(invoice)) {
          const paidAmount = parseFloat(invoice?.paidAmount as string) || 0;
          return paidAmount > this.BALANCE_EPSILON ? "partial" : "no";
        }
        return "partial";
      }
    }
  }

  loadCategories() {
    this.companyService.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  loadServices() {
    this.companyService.getAllServices().subscribe({
      next: (services) => {
        this.services = services;
        if (this.pendingServiceNames.length) {
          const wanted = this.pendingServiceNames.map((n) =>
            n.trim().toLowerCase(),
          );
          this.selectedServices = this.services.filter((s) =>
            wanted.includes(s.name?.trim().toLowerCase() ?? ""),
          );
          const unmatched = this.pendingServiceNames.filter(
            (n) =>
              !this.selectedServices.some(
                (s) => s.name?.trim().toLowerCase() === n.trim().toLowerCase(),
              ),
          );
          if (unmatched.length) {
            this.alertMessage = `Service not found: ${unmatched.join(", ")}`;
          }
          this.pendingServiceNames = [];
          this.currentFilter = this.getCurrentFilterValues();
          this.getInvoices();
          this.getMissingInvoicesNumbers();
        }
        this.filteredServices = this.serviceInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterServices(value)),
        );
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again later";
        if (this.pendingServiceNames.length) {
          this.pendingServiceNames = [];
          this.getInvoices();
        }
      },
    });
  }

  selectService(event: MatAutocompleteSelectedEvent): void {
    const selectedService = event.option.value as Service;
    if (selectedService && !this.selectedServices.includes(selectedService)) {
      this.selectedServices.push(selectedService);
    }
    if (this.serviceInput && this.serviceInput.nativeElement) {
      this.serviceInputControl.setValue("");
      this.serviceInput.nativeElement.value = "";
      this.serviceInput?.nativeElement.blur();
      this.serviceInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeService(service: Service): void {
    this.serviceInput?.nativeElement?.blur();
    const index = this.selectedServices.indexOf(service);
    if (index >= 0) {
      this.selectedServices.splice(index, 1);
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  private _filterServices(value: string | Service): Service[] {
    const filterValue =
      typeof value === "string"
        ? value.toLowerCase()
        : value?.name?.toLowerCase() || "";
    return this.services.filter((service) =>
      service.name?.toLowerCase().includes(filterValue),
    );
  }
}

export interface InvoiceExportData {
  company: string;
  serviceNumber?: string;
  service: string;
  invoiceNumbers: string;
  invoiceDate?: string;
  invoiceMonth?: string;
  employee: string;
  preparedBy: string;
  grossAmount: number | string;
  vat: number | string;
  total: number | string;
  paid: number | string;
  balance: number | string;
  contactEmail?: string;
  contactPhone?: string;
  creditNote?: number | string; // ← added
  serviceStatusName?: string;
}

export function formatMonthYear(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long", // "April"
  });
}
