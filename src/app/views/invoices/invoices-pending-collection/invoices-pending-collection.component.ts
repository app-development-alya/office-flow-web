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
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { subDays, startOfToday } from "date-fns";
import _ from "lodash";
import { Observable, startWith, map } from "rxjs";
import { dateRangeValidator } from "../../../../app/common/validator";
import { Company } from "../../../../app/model/company";
import { Pagination } from "../../../../app/model/company-service";
import { Consultancy } from "../../../../app/model/consultancy";
import { Employee } from "../../../model/employe";
import { Filter } from "../../../model/filter";
import { InvoiceDetail, Invoice } from "../../../../app/model/invoice";
import { InvoiceFilterRequest } from "../../../model/invoice-filter-request";
import { Status } from "../../../model/service";
import { toUser } from "../../../model/user";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { EmployeeService } from "../../employees/employee.service";
import { formatDate } from "../../company-services/list-services/list-services.component";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { SelectionModel } from "@angular/cdk/collections";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { RegionService } from "../../regions/region.service";
import { Region } from "../../../../app/model/region";
import { timeAgo } from "../../../common/date.format";
import { InvoiceExportData } from "../invoices.component";
import * as XLSX from "xlsx";
import { EventBusService } from "../../../../app/common/event-bus-service";

@Component({
  selector: "app-invoices-pending-collection",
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
    MatCheckboxModule,
  ],
  templateUrl: "./invoices-pending-collection.component.html",
  styleUrl: "./invoices-pending-collection.component.scss",
})
export class InvoicesPendingCollectionComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  filterForm: FormGroup;
  isFilterPanelOpen = false;
  invoices: InvoiceDetail[] = [];
  missingInvoices: string[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "select",
    "soafile",
    "client",
    "invoicedate",
    "total",
    "creditnote",
    "paidamount",
    "balance",
    "email",
    "employee",
    "sendDate",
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
  selection = new SelectionModel<any>(true, []);

  regions: Region[] = [];
  isLoadingEmployees = false;
  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 99999,
  };
  selectedRegions: number[] = [];
  selectedFiles: { [invoiceId: string]: File[] } = {};

  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private employeeService: EmployeeService,
    private companyService: CompanyManager,
    private authService: AuthService,
    private router: Router,
    private regionService: RegionService,
    private eventBus: EventBusService,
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
      fromDate: subDays(startOfToday(), 97).toISOString(),
      toDate: subDays(startOfToday(), 7).toISOString(),
    };

    this.currentFilter = this.getCurrentFilterValues();

    this.filterForm = this.fb.group(
      {
        employeeInput: [""],
        companyInput: [""],
        regionInput: ["all"],
        fromDate: new FormControl(null),
        toDate: new FormControl(null),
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
    } else {
      this.getEmployees();
    }

    this.filterForm = this.fb.group(
      {
        employeeInput: [""],
        companyInput: [""],
        regionInput: ["all"],
        fromDate: subDays(startOfToday(), 97).toISOString(),
        toDate: subDays(startOfToday(), 7).toISOString(),
      },
      { validators: dateRangeValidator() },
    );

    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });

    this.currentFilter = this.getCurrentFilterValues();

    this.loadCompanies();
    this.getInvoicesWithPendingCollection();

    if (this.authService.getUser() != undefined) {
      this.getUserDetail();
    }
    this.invoiceLabel = this.getInvoiceLabel();
  }

  isEmployee(): boolean {
    return (
      this.role?.toLowerCase() === "employee" && this.employeeId !== undefined
    );
  }

  getEmployees() {
    this.employeeService.getAllEmployeesForAdminWithoutRestriction().subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
        this.currentFilter = this.getCurrentFilterValues();
        this.getInvoicesWithPendingCollection();
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.currentFilter = this.getCurrentFilterValues();
        this.getInvoicesWithPendingCollection();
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

  getInvoicesWithPendingCollection() {
    this.isLoading = true;
    this.companyManager
      .fetchInvoicesWithPendingCollection(this.currentFilter, this.pagination)
      .subscribe({
        next: (invoices) => {
          this.invoices = invoices.data || [];
          this.pagination = invoices.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.totalInvoiceAmount = invoices.totalInvoiceAmount ?? 0;
          this.totalPaidAmount = invoices.totalPaidAmount ?? 0;
          this.totalCreditNoteAmount = invoices.totalCreditNoteAmount ?? 0;
          this.isLoading = false;
          this.invoiceLabel = this.getInvoiceLabel();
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
    this.getAppliedFilters();
    this.getInvoicesWithPendingCollection();
    this.invoiceLabel = this.getInvoiceLabel();
  }

  getCurrentFilterValues(): InvoiceFilterRequest {
    const employees = this.selectedEmployees
      .map((employee) => employee.id)
      .filter((id) => id !== undefined) as string[];
    return {
      categories: this.filterForm?.get("categories")?.value || [],
      paid: this.filterForm?.get("status")?.value ?? null,
      employees: employees,
      fromDate: this.filterForm?.get("fromDate")?.value || null,
      toDate: this.filterForm?.get("toDate")?.value || null,
      companies: this.selectedCompanies
        .map((company) => company.id)
        .filter((id) => id !== undefined) as string[],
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
    });

    this.consultancyTitle = "";
    this.consultancy = null;
    this.selectedCompanies = [];

    this.selectedEmployees = [];
    this.selectedStatuses = [];
    this.currentFilter = this.filter;
    this.getAppliedFilters();
    this.getInvoicesWithPendingCollection();
    this.invoiceLabel = this.getInvoiceLabel();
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
        this.isLoading = false;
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
    this.getInvoicesWithPendingCollection();
  }

  getStatusColorFromDate(dateStr: string | undefined): string | undefined {
    if (!dateStr) return "red";

    const inputDate = new Date(dateStr).getTime();
    const now = Date.now();
    const diffInMs = now - inputDate;
    const diffInHours = diffInMs / (1000 * 60 * 60);

    if (diffInHours <= 48) {
      return "green";
    }

    return "red";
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

    return this.appliedFilters;
  }

  getInvoiceLabel(): string {
    const { fromDate, toDate } = this.currentFilter;
    const totalRecords = this.pagination.totalRecords;
    if (fromDate && toDate) {
      return `${totalRecords} invoices pending collection between ${formatDate(
        fromDate,
      )} and ${formatDate(toDate)}`;
    } else if (fromDate) {
      return `${totalRecords} invoices pending collection from ${formatDate(
        fromDate,
      )}`;
    } else if (toDate) {
      return `${totalRecords} invoices pending collection till ${formatDate(
        toDate,
      )}`;
    }

    return `${totalRecords} invoices pending collection`;
  }

  isAdmin(): boolean {
    return this.role?.toLowerCase() === "admin";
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

  notifyClient() {
    this.isLoading = true;
    const invoices = this.selection.selected.map((invoice) => invoice.id) ?? [];

    this.companyManager
      .sendInvoicePendingNotificationToClient(invoices, this.selectedFiles)
      .subscribe({
        next: () => {
          this.selection.clear();
          this.isLoading = false;
          this.alertMessage = "Notification sent successfully";
          this.selection.clear();
          this.selectedFiles = {};
          this.getInvoicesWithPendingCollection();
        },
        error: (error) => {
          this.selection.clear();
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
        },
      });
  }

  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.invoices.length;
    return numSelected === numRows;
  }

  selectAll() {
    if (this.isAllSelected()) {
      this.selection.clear();
      this.selectedFiles = {};
    } else {
      this.invoices.forEach((row) => this.selection.select(row));
    }
  }

  onRowToggle(invoice: InvoiceDetail, event: Event) {
    event.stopImmediatePropagation();
    if (
      (event.target as HTMLElement).closest('input[type="file"], .mat-icon')
    ) {
      return;
    }
    this.selection.toggle(invoice);
  }

  getSelectedInvoicesWithFiles(): any[] {
    return this.selection.selected.filter(
      (invoice) => this.selectedFiles[invoice.id]?.length > 0,
    );
  }

  hasSelection() {
    return this.selection.hasValue() === true;
  }

  getFilesForInvoice(invoiceId: string): File[] | null {
    return this.selectedFiles[invoiceId] || null;
  }

  getFilesName(invoiceId: string): string {
    let files = this.selectedFiles[invoiceId] || [];
    if (files.length > 0) {
      return files[0].name;
    }
    return "";
  }

  onFileSelected(event: Event, invoice: InvoiceDetail): void {
    event.stopPropagation(); // Prevent row toggle
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFiles[invoice.id ?? ""] = Array.from(input.files);
      // Make sure the invoice is selected
      if (!this.selection.isSelected(invoice)) {
        this.selection.select(invoice);
      }
    }
  }

  removeFiles(invoiceId: string, event?: Event): void {
    if (event) event.stopPropagation();
    delete this.selectedFiles[invoiceId];
  }

  openConfirmDialog(): void {
    let message =
      "Are you sure you want to send notifications for the selected invoices?";

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "400px",
      data: {
        title: "Confirm send notification",
        message: message,
        cancelButtonTitle: "Cancel",
        submitButtonTitle: "Confirm",
        isHtml: true,
      },
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.notifyClient();
      }
    });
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
  }

  getEmployeesBasedOnRegion(regionId: number | null) {
    this.isLoadingEmployees = true;
    this.isLoading = true;
    this.employeeService.getAllEmployeesBasedOnRegion(regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
        if (regionId) {
          this.selectedEmployees = [...this.employees];
          this.currentFilter.employees = this.selectedEmployees
            .map((employee) => employee.id)
            .filter((id): id is string => id !== undefined);
        }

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

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() === "superadmin";
  }

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  exportToExcel() {
    this.isLoading = true;
    const exportData: InvoiceExportData[] = this.invoices.map(
      (invoice: any) => {
        let invoiceNumbers = invoice.invoiceNumber;
        let paidAmount = invoice.paid === 1 ? Number(invoice.total) : 0;
        let balance = invoice.total - paidAmount;
        return {
          company: invoice.company?.name ?? "",
          service: invoice.service?.name ?? "",
          invoiceNumbers: invoiceNumbers,
          invoiceDate: formatDate(invoice.invoiceDate),
          contactEmail: invoice.company.email,
          contactPhone: invoice.company.phoneNumber,
          employee: `${invoice.employee?.firstName ?? ""} ${
            invoice.employee?.lastName ?? ""
          }`,
          preparedBy: invoice.preparedBy,
          grossAmount: Number(invoice.gross ?? 0),
          vat: Number(invoice.vat ?? 0),
          total: Number(invoice.total ?? 0),
          paid: Number(paidAmount),
          balance: Number(balance),
        };
      },
    );

    const totalInvoiceAmount = this.totalInvoiceAmount ?? 0;
    const totalPaidAmount = this.totalPaidAmount ?? 0;
    const balanceAmount = totalInvoiceAmount - totalPaidAmount;

    const summaryRow: InvoiceExportData = {
      company: "",
      service: "",
      invoiceNumbers: "",
      invoiceDate: "",
      contactEmail: "",
      contactPhone: "",
      employee: "",
      preparedBy: "",
      grossAmount: "",
      vat: "",
      total: Number(totalInvoiceAmount),
      paid: Number(totalPaidAmount),
      balance: Number(balanceAmount),
    };

    exportData.push(summaryRow);

    // Create an empty worksheet to start from scratch
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);

    // Add title and headers
    const headers = [`${this.getInvoiceLabel()}`];
    const contentHeaders = [
      "Company",
      "Service",
      "Invoice Number(S)",
      "Invoice Date",
      "Contact Email",
      "Contact Phone",
      "Employee",
      "Prepared By",
      "Gross Amount",
      "VAT (%)",
      "Total",
      "Paid",
      "Balance",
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

    const numberFormat = "#,##0.00";
    const numberCellStyle = { s: { numFmt: numberFormat } };

    for (let r = 3; r <= exportData.length + 2; r++) {
      for (let c = 0; c <= lastColumnIndex; c++) {
        const cellAddress = XLSX.utils.encode_col(c) + r;
        const cell = worksheet[cellAddress];

        if (cell) {
          cell.s = {
            ...cell.s,
            font: { bold: false },
            alignment: { horizontal: "left" },
          };

          if (c === 3 || c === 5 || c === 6 || c === 7) {
            cell.s = { ...cell.s, ...numberCellStyle };
          }
        }
      }
    }

    worksheet["!cols"] = [
      { wch: 50 },
      { wch: 35 },
      { wch: 25 },
      { wch: 15 },
      { wch: 30 },
      { wch: 15 },
      { wch: 25 },
      { wch: 25 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
    ];

    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Invoices");

    XLSX.writeFile(
      workbook,
      `invoices-pending-collection${new Date().toISOString()}.xlsx`,
    );
    this.isLoading = false;
  }

  getBalanceAmount(invoice: InvoiceDetail): number {
    const paidAmount = parseFloat(invoice.paidAmount as string) || 0;
    const creditNote = parseFloat(invoice.creditNoteTotal as string) || 0;
    const total = parseFloat(invoice.total as string) || 0;

    const balance = total - (paidAmount + creditNote);
    return balance;
  }
}
