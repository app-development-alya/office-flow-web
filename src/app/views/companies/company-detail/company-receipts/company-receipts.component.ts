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
import { Router, ActivatedRoute } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { subDays, startOfToday, endOfToday } from "date-fns";
import _ from "lodash";
import { Observable } from "rxjs";
import { dateRangeValidator } from "../../../../../app/common/validator";
import { Company } from "../../../../../app/model/company";
import { Pagination } from "../../../../../app/model/company-service";
import { Filter } from "../../../../../app/model/filter";
import { InvoiceDetail, Invoice } from "../../../../../app/model/invoice";
import { InvoiceFilterRequest } from "../../../../../app/model/invoice-filter-request";
import { Status } from "../../../../../app/model/service";
import { AuthService } from "../../../../../app/views/auth/auth.service";
import { CompanyManager } from "../../company.manager";
import { formatDate } from "../../../../../app/views/company-services/list-services/list-services.component";
import { GenerateReceiptComponent } from "./generate-receipt/generate-receipt.component";
import { ReceiptFilterRequest } from "../../../../model/receipt-filter-request";
import { InvoiceAmount, Receipt } from "../../../../model/receipt";

@Component({
  selector: "app-company-receipts",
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
  templateUrl: "./company-receipts.component.html",
  styleUrl: "./company-receipts.component.scss",
})
export class CompanyReceiptsComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  filterForm: FormGroup;
  isFilterPanelOpen = false;
  receipts: Receipt[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "number",
    "receiptDate",
    "paymentMethod",
    "employee",
    "contractAmount",
    "actions",
  ];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];

  filter: ReceiptFilterRequest;
  currentFilter: InvoiceFilterRequest;
  company?: Company;

  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: Status[] = [];
  isEndingThisWeek?: boolean = false;
  isEndingThisMonth?: boolean = false;
  totalInvoiceAmount: number = 0;
  totalPaidAmount: number = 0;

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
      companies: [],
      fromDate: subDays(startOfToday(), 365).toISOString(),
      toDate: endOfToday().toISOString(),
    };
    this.currentFilter = this.filter;

    this.filterForm = this.fb.group(
      {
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
        companies: [this.company?.id!],
        fromDate: subDays(startOfToday(), 365).toISOString(),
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

    this.getReceipts();

    this.invoiceLabel = this.getInvoiceLabel();
  }

  loadCompany(companyId: string) {
    this.companyManager.getCompany(companyId).subscribe({
      next: (company) => {
        this.company = company;
        this.filter = {
          companies: [this.company?.id!],
          fromDate: subDays(startOfToday(), 365).toISOString(),
          toDate: endOfToday().toISOString(),
        };
        this.currentFilter = this.filter;
        this.getReceipts;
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

  getReceipts() {
    this.isLoading = true;
    this.companyManager
      .fetchAllReceiptsByCompany(this.currentFilter, this.pagination)
      .subscribe({
        next: (receipts) => {
          this.receipts = receipts || [];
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
    this.getReceipts();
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
    this.getReceipts();
    this.invoiceLabel = this.getInvoiceLabel();
  }

  onEditReceipt() {
    const dialogConfig: any = {
      maxWidth: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: { company: this.company },
    };

    const dialogRef = this.dialog.open(GenerateReceiptComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      this.getReceipts();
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
    this.getReceipts();
  }

  onStatusChange(event: any): void {
    this.currentFilter = this.getCurrentFilterValues();
  }

  getInvoiceNumber(invoice: Invoice): string {
    if (!invoice.details || invoice.details.length === 0) {
      return "";
    }

    return invoice.details.map((detail) => detail.invoiceNumber).join(", ");
  }

  getInvoiceLabel(): string {
    const { fromDate, toDate } = this.currentFilter;
    const totalRecords = this.pagination.totalRecords;
    if (fromDate && toDate) {
      return `${totalRecords} receipts between ${formatDate(
        fromDate,
      )} and ${formatDate(toDate)}`;
    } else if (fromDate) {
      return `${totalRecords} receipts from ${formatDate(fromDate)}`;
    } else if (toDate) {
      return `${totalRecords} receipts till ${formatDate(toDate)}`;
    }

    return `${totalRecords} receipts`;
  }

  closeView() {
    this.showView = false;
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "proadmin"
    );
  }

  downloadFile(event: Event, receipt: Receipt): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    let invoiceId: string | number | undefined = undefined;
    if (receipt.invoices && receipt.invoices.length > 0) {
      invoiceId = receipt.invoices[0].invoiceId;
    }

    this.companyManager.fetchReceiptUrl(invoiceId, receipt.id).subscribe({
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

  getPaymentMethodString(value: number | string) {
    switch (value) {
      case 1:
      case "1":
        return "Cash";
      case 2:
      case "2":
        return "Cheque";
      case 3:
      case "3":
        return "Online Transfer";
      default:
        return "Cash"; // Optional, to handle cases when no match is found
    }
  }

  calculateTotalAmount(invoices: InvoiceAmount[]): number {
    if (!invoices || invoices.length === 0) return 0;

    return invoices
      .map((invoice) => Number(invoice.amount) || 0) // Ensure each amount is treated as a number
      .reduce((acc, curr) => acc + curr, 0); // Sum all the amounts
  }

  showInvoice(): boolean {
    return (
      this.role?.toLowerCase() !== "restrictedadmin" &&
      this.role?.toLowerCase() !== "restrictedemployee"
    );
  }

  deleteReceipt(event: Event, receipt: Receipt): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager
      .removeReceiptWithMultipleInvoices(receipt.id)
      .subscribe({
        next: () => {
          this.receipts = this.receipts?.filter(
            (inv) => inv?.id !== receipt?.id,
          );
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  getConsultancy(): string {
    return this.company?.consultancy?.[0]?.name || "N/A";
  }
}
