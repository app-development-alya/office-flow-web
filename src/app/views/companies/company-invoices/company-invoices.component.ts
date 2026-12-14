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
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { ActivatedRoute, Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { subDays, endOfToday, startOfToday } from "date-fns";
import _ from "lodash";
import { Observable, startWith, map } from "rxjs";
import { dateRangeValidator } from "../../../common/validator";
import { Company } from "../../../model/company";
import { Pagination } from "../../../model/company-service";
import { Filter } from "../../../model/filter";
import { InvoiceDetail, Invoice } from "../../../model/invoice";
import { Status } from "../../../model/service";
import { AuthService } from "../../auth/auth.service";
import { EmployeeService } from "../../employees/employee.service";
import { CompanyManager } from "../company.manager";
import { InvoiceFilterRequest } from "../../../model/invoice-filter-request";
import { formatDate } from "../../company-services/list-services/list-services.component";
import * as XLSX from "xlsx";

@Component({
  selector: "app-company-invoices",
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
  templateUrl: "./company-invoices.component.html",
  styleUrl: "./company-invoices.component.scss",
})
export class CompanyInvoicesComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  filterForm: FormGroup;
  isFilterPanelOpen = false;
  invoices: InvoiceDetail[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "name",
    "invoicenumbers",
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

  filter: InvoiceFilterRequest;
  currentFilter: InvoiceFilterRequest;
  company?: Company;

  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: Status[] = [];
  isEndingThisWeek?: boolean = false;
  isEndingThisMonth?: boolean = false;
  totalInvoiceAmount: number = 0;
  totalPaidAmount: number = 0;
  totalCreditNoteAmount: number = 0;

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
  detailUrl = "";

  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId || null;

    this.filter = {
      paid: null,
      categories: [],
      employees: [],
      companies: [],
      fromDate: subDays(startOfToday(), 730).toISOString(),
      toDate: endOfToday().toISOString(),
    };
    this.currentFilter = this.filter;

    this.filterForm = this.fb.group(
      {
        status: null,
        employeeInput: [""],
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

    this.currentFilter = this.getCurrentFilterValues();
  }

  ngOnInit(): void {
    const companyId = this.route.snapshot.paramMap.get("id");
    this.detailUrl = `/companies/${companyId}`;
    if (history.state.company) {
      this.company = history.state.company;
      this.filter = {
        paid: null,
        categories: [],
        companies: [this.company?.id!],
        fromDate: subDays(startOfToday(), 730).toISOString(),
        toDate: endOfToday().toISOString(),
      };
      this.currentFilter = this.filter;
    } else {
      if (companyId) {
        this.loadCompany(companyId);
      }
    }

    this.filterForm = this.fb.group(
      {
        status: null,
        fromDate: new FormControl(subDays(startOfToday(), 365)),
        toDate: new FormControl(endOfToday()),
      },
      { validators: dateRangeValidator() },
    );
    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });
    this.currentFilter = { ...this.filter };

    this.getInvoices();

    this.invoiceLabel = this.getInvoiceLabel();
  }

  loadCompany(companyId: string) {
    this.companyManager.getCompany(companyId).subscribe({
      next: (company) => {
        this.company = company;
        this.filter = {
          paid: null,
          categories: [],
          employees: [],
          companies: [this.company?.id!],
          fromDate: subDays(startOfToday(), 365).toISOString(),
          toDate: endOfToday().toISOString(),
        };
        this.currentFilter = this.filter;
        this.getInvoices;
      },
    });
  }

  isEmployee(): boolean {
    return (
      this.role?.toLowerCase() === "employee" && this.employeeId !== undefined
    );
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getInvoices() {
    this.isLoading = true;
    this.companyManager
      .fetchAllInvoices(this.currentFilter, this.pagination)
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
    this.getInvoices();
    this.invoiceLabel = this.getInvoiceLabel();
  }

  getCurrentFilterValues(): InvoiceFilterRequest {
    return {
      categories: this.filterForm?.get("categories")?.value || [],
      paid: this.filterForm?.get("status")?.value ?? null,
      fromDate: this.filterForm?.get("fromDate")?.value || null,
      toDate: this.filterForm?.get("toDate")?.value || null,
      companies: [this.company?.id!],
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

    this.selectedStatuses = [];
    this.currentFilter = { ...this.filter };
    this.getAppliedFilters();
    this.getInvoices();
    this.invoiceLabel = this.getInvoiceLabel();
  }

  onOpenInvoices(event: Event, invoiceDetail: InvoiceDetail) {
    event.stopImmediatePropagation();
    const url = `companies/${invoiceDetail.company?.id}/invoice/${invoiceDetail?.companyServiceId}`;
    this.router.navigate([url], {
      state: {
        invoice: invoiceDetail,
        isFromCompanyInvoices: true,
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

    const creditNoteAmount = Number(invoice.creditNoteTotal) || 0;
    switch (invoice?.paid) {
      case 1:
        return "green";
      case 2:
        return "orange";
      case 0:
        if (creditNoteAmount > 0) {
          return "gray";
        } else {
          return "red";
        }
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
    const exportData: InvoiceExportData[] = invoices.map((invoice: any) => {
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
    });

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

    XLSX.writeFile(workbook, `invoices-${new Date().toISOString()}.xlsx`);
  }

  closeView() {
    this.showView = false;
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

  getConsultancy(): string {
    return this.company?.consultancy?.[0]?.name || "N/A";
  }

  getBalanceAmount(invoice: InvoiceDetail): number {
    const paidAmount = parseFloat(invoice.paidAmount as string) || 0;
    const creditNote = parseFloat(invoice.creditNoteTotal as string) || 0;
    const total = parseFloat(invoice.total as string) || 0;

    const balance = total - (paidAmount + creditNote);
    return balance;
  }

  private readonly BALANCE_EPSILON = 1;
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
    switch (this.getPaymentStatus(invoice)) {
      case "paid":
        return "status-completed"; // Green
      case "partial":
        return "status-inprogress"; // Orange
      case "credited":
        return "status-cancelled"; // Gray
      case "unpaid":
        return "status-overdue"; // Red
    }
  }

  getStatusLabel(invoice: InvoiceDetail | undefined): string {
    switch (this.getPaymentStatus(invoice)) {
      case "paid":
        return "Yes";
      case "partial":
        return "Partial";
      case "credited":
        return "Credited";
      case "unpaid":
        return "No";
    }
  }
}

interface InvoiceExportData {
  company: string;
  service: string;
  invoiceNumbers: string;
  invoiceDate: string;
  employee: string;
  preparedBy: string;
  grossAmount: number | string;
  vat: number | string;
  total: number | string;
  paid: number | string;
  balance: number | string;
  contactEmail?: string;
  contactPhone?: string;
}
