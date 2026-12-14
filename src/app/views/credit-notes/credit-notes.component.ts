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
import { subDays, endOfToday, startOfToday } from "date-fns";
import _ from "lodash";
import { Observable, startWith, map } from "rxjs";
import { AuthService } from "../auth/auth.service";
import { CompanyManager } from "../companies/company.manager";
import { EmployeeService } from "../employees/employee.service";
import { Company } from "../../model/company";
import { Pagination } from "../../model/company-service";
import { Employee } from "../../model/employe";
import { InvoiceDetail, Invoice } from "../../model/invoice";
import { InvoiceFilterRequest } from "../../model/invoice-filter-request";
import { Status } from "../../model/service";
import { toUser } from "../../model/user";
import { Filter } from "../../model/filter";
import { dateRangeValidator } from "../../common/validator";
import { formatDate } from "../company-services/list-services/list-services.component";
import * as XLSX from "xlsx";
import { CreditNoteFilterRequest } from "../../model/credit-note-filter-request";
import { CreditNote } from "../../model/credit-note";
import { EventBusService } from "../../../app/common/event-bus-service";

@Component({
  selector: "app-credit-notes",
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
  ],
  templateUrl: "./credit-notes.component.html",
  styleUrl: "./credit-notes.component.scss",
})
export class CreditNotesComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  filterForm: FormGroup;
  isFilterPanelOpen = false;
  creditNotes: CreditNote[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "client",
    "creditNoteDate",
    "employee",
    "contractAmount",
    "vat",
    "total",
    "actions",
  ];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedCompanies: Company[] = [];

  filter: CreditNoteFilterRequest;
  currentFilter: CreditNoteFilterRequest;
  companies: Company[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();

  employees: Employee[] = [];
  filteredEmployees: Observable<Employee[]> = new Observable<Employee[]>();
  selectedEmployees: Employee[] = [];

  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: Status[] = [];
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

  creditNoteLabel?: string | null = null;
  showView: boolean = true;
  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private employeeService: EmployeeService,
    private companyService: CompanyManager,
    private authService: AuthService,
    private router: Router,
    private eventBus: EventBusService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId || null;

    this.filter = {
      categories: [],
      employees: [],
      companies: [],
      fromDate: subDays(startOfToday(), 30).toISOString(),
      toDate: endOfToday().toISOString(),
    };
    this.currentFilter = this.filter;

    this.filterForm = this.fb.group(
      {
        status: null,
        employeeInput: [""],
        companyInput: [""],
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
    this.getEmployees();
    this.filterForm = this.fb.group(
      {
        employeeInput: [""],
        companyInput: [""],
        status: null,
        fromDate: new FormControl(subDays(endOfToday(), 30)),
        toDate: new FormControl(endOfToday()),
      },
      { validators: dateRangeValidator() },
    );
    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });
    this.currentFilter = { ...this.filter };

    this.loadCompanies();
    this.getCreditNotes();

    if (this.authService.getUser() != undefined) {
      this.getUserDetail();
    }
    this.creditNoteLabel = this.getCreditNoteLabel();
  }

  isEmployee(): boolean {
    return (
      this.role?.toLowerCase() === "employee" && this.employeeId !== undefined
    );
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
        this.getCreditNotes();
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.currentFilter = this.getCurrentFilterValues();
        this.getCreditNotes();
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

  getCreditNotes() {
    this.isLoading = true;
    this.companyManager
      .fetchAllCreditNotes(this.currentFilter, this.pagination)
      .subscribe({
        next: (creditNotes) => {
          this.creditNotes = creditNotes.data || [];
          this.pagination = creditNotes.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.totalCreditNoteAmount = creditNotes.totalCreditNoteAmount ?? 0;
          this.isLoading = false;
          this.creditNoteLabel = this.getCreditNoteLabel();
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
    this.getCreditNotes();
    this.creditNoteLabel = this.getCreditNoteLabel();
  }

  getCurrentFilterValues(): InvoiceFilterRequest {
    const employees = this.selectedEmployees
      .map((employee) => employee.id)
      .filter((id) => id !== undefined) as string[];
    return {
      categories: this.filterForm?.get("categories")?.value || [],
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
    this.selectedCompanies = [];

    this.selectedEmployees = [];
    this.selectedStatuses = [];
    this.currentFilter = { ...this.filter };
    this.getAppliedFilters();
    this.getCreditNotes();
    this.creditNoteLabel = this.getCreditNoteLabel();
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

  onOpenCreditNote(event: Event, creditNote: CreditNote) {
    event.stopImmediatePropagation();
    const url = `companies/${creditNote.invoice?.company?.id}/invoice/${creditNote.invoice?.companyServiceId}/credit-note`;
    this.router.navigate([url], {
      state: {
        invoice: creditNote.invoice,
        isFromCreditNotes: true,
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
    this.getCreditNotes();
  }

  getStatusColor(status: number | undefined): string | undefined {
    switch (status) {
      case 1:
        return "green";
      case 2:
        return "orange";
      case 0:
        return "red";
      default:
        return undefined;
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

    if (
      this.currentFilter.companies &&
      this.currentFilter.companies.length > 0
    ) {
      let companyFilter: string[] = [];
      this.currentFilter.companies.forEach((companyId) => {
        const company = this.companies.find((cmp) => cmp.id === companyId);
        if (company) {
          companyFilter.push(company.name ?? "");
        }
      });
      let filter = { key: "Companies", value: companyFilter };
      this.appliedFilters.push(filter);
    }

    return this.appliedFilters;
  }

  getCreditNoteLabel(): string {
    const { fromDate, toDate } = this.currentFilter;
    const totalRecords = this.pagination.totalRecords;
    if (fromDate && toDate) {
      return `${totalRecords} credit notes between ${formatDate(
        fromDate,
      )} and ${formatDate(toDate)}`;
    } else if (fromDate) {
      return `${totalRecords} credit notes from ${formatDate(fromDate)}`;
    } else if (toDate) {
      return `${totalRecords} credit notes till ${formatDate(toDate)}`;
    }

    return `${totalRecords} credit notes`;
  }

  getAllCreditNotesAndExport() {
    this.isLoading = true;
    let pagination: Pagination = { ...this.pagination, pageSize: 9999999 };
    this.companyManager
      .fetchAllCreditNotes(this.currentFilter, pagination)
      .subscribe({
        next: (creditNotes) => {
          this.isLoading = false;
          this.exportToExcel(creditNotes.data || []);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  exportToExcel(creditNotes: CreditNote[]) {
    const exportData: CreditNoteExportData[] = creditNotes.map(
      (creditNote: any) => {
        let creditNoteNumber = creditNote.creditNoteNumber;
        return {
          company: creditNote.invoice?.company?.name ?? "",
          service: creditNote.invoice?.service?.name ?? "",
          creditNoteNumber: creditNoteNumber,
          creditNoteDate: formatDate(creditNote.creditNoteDate ?? ""),
          invoiceDate: formatDate(creditNote.invoice?.invoiceDate ?? ""),
          employee: `${creditNote.invoice?.employee?.firstName ?? ""} ${
            creditNote.invoice?.employee?.lastName ?? ""
          }`,
          preparedBy: creditNote.invoice?.preparedBy,
          grossAmount: Number(creditNote.invoice?.gross ?? 0),
          vat: Number(creditNote.invoice?.vat ?? 0),
          total: Number(creditNote.invoice?.total ?? 0),
          contactEmail: creditNote.invoice?.company?.email,
          contactPhone: creditNote.invoice?.company?.phoneNumber,
        };
      },
    );

    const totalCreditNoteAmount = this.totalCreditNoteAmount ?? 0;

    const summaryRow: CreditNoteExportData = {
      company: "",
      service: "",
      creditNoteNumber: "",
      creditNoteDate: "",
      invoiceDate: "",
      contactEmail: "",
      contactPhone: "",
      employee: "",
      preparedBy: "",
      grossAmount: "",
      vat: "",
      total: Number(totalCreditNoteAmount),
    };

    exportData.push(summaryRow);

    // Create an empty worksheet to start from scratch
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);

    // Add title and headers
    const headers = [`${this.getCreditNoteLabel()}`];
    const contentHeaders = [
      "Company",
      "Service",
      "Credit note number",
      "Credit Note date",
      "Invoice Date",
      "Employee",
      "Prepared By",
      "Gross Amount",
      "VAT (%)",
      "Total",
      "Contact Email",
      "Contact Phone",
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
      { wch: 20 },
      { wch: 15 },
      { wch: 30 },
      { wch: 15 },
      { wch: 25 },
      { wch: 35 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
    ];

    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Credit-notes");

    XLSX.writeFile(workbook, `Credit-notes-${new Date().toISOString()}.xlsx`);
  }

  closeView() {
    this.showView = false;
  }

  isAdmin(): boolean {
    return this.role?.toLowerCase() === "admin";
  }

  downloadFile(event: Event, creditNote: CreditNote): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager
      .fetchCreditNoteUrl(creditNote.id, creditNote.invoice?.id)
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

  openInvoiceInNewTab(creditNote: CreditNote) {
    if (!creditNote.invoice?.company?.id || !creditNote.invoice?.id) {
      console.warn("Invoice data is missing");
      return;
    }

    const url = `#/companies/${creditNote.invoice.company.id}/invoice/${creditNote.invoice.id}`;

    window.open(url, "_blank");
  }
}

export interface CreditNoteExportData {
  company: string;
  service: string;
  creditNoteNumber: string;
  creditNoteDate: string;
  invoiceDate: string;
  employee: string;
  preparedBy: string;
  grossAmount: number | string;
  vat: number | string;
  total: number | string;
  contactEmail?: string;
  contactPhone?: string;
}
