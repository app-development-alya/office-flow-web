import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { NgIf, CommonModule } from "@angular/common";
import { Component, ElementRef, inject, ViewChild } from "@angular/core";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from "@angular/forms";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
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
import {
  subDays,
  startOfToday,
  endOfToday,
  addDays,
  endOfMonth,
  endOfWeek,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import _, { max } from "lodash";
import { Observable } from "rxjs";
import { dateRangeValidator } from "../../../../common/validator";
import { Company } from "../../../../model/company";
import { Pagination } from "../../../../model/company-service";
import { Filter } from "../../../../model/filter";
import { Invoice } from "../../../../model/invoice";
import { InvoiceFilterRequest } from "../../../../model/invoice-filter-request";
import { Receipt, InvoiceAmount } from "../../../../model/receipt";
import { ReceiptFilterRequest } from "../../../../model/receipt-filter-request";
import { Status } from "../../../../model/service";
import { AuthService } from "../../../auth/auth.service";
import { CompanyManager } from "../../company.manager";
import { formatDate } from "../../../company-services/list-services/list-services.component";
import { Proposal } from "../../../../model/proposal";
import { GenerateProposalComponent } from "./generate-proposal/generate-proposal.component";
import {
  trigger,
  state,
  style,
  transition,
  animate,
} from "@angular/animations";
import { SignedProposalModalComponent } from "./signed-proposal-modal/signed-proposal-modal.component";
import { SendProposalModalComponent } from "./send-proposal-modal/send-proposal-modal.component";
import { StatusInputModalComponent } from "./status-input-modal/status-input-modal.component";
import { UploadProposalModalComponent } from "./upload-proposal-modal/upload-proposal-modal.component";
import { ConfirmDialogComponent } from "../../../../../app/views/confirm-dialog/confirm-dialog.component";
import { ClientStatusModalComponent } from "../../../all-proposals/client-status-modal/client-status-modal.component";
import { ProposalFilterRequest } from "../../../../model/proposal-filter-request";
import { ProformaModalComponent } from "./proforma-modal/proforma-modal.component";

@Component({
  selector: "app-proposals",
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
  templateUrl: "./proposals.component.html",
  styleUrl: "./proposals.component.scss",
  animations: [
    trigger("expandCollapse", [
      state(
        "collapsed",
        style({
          maxHeight: "120px",
          overflow: "hidden",
        }),
      ),
      state(
        "expanded",
        style({
          height: "*",
          maxHeight: "*",
          overflow: "visible",
        }),
      ),
      transition("collapsed <=> expanded", [animate("300ms ease-in-out")]),
    ]),
  ],
})
export class ProposalsComponent {
  filterForm: FormGroup;
  isFilterPanelOpen = false;
  proposals: Proposal[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "number",
    "type",
    "proposalDate",
    // "period",
    // "scope",
    "amount",
    "status",
    "clientStatus",
    // "remarks",
    "preparedBy",
    "sendStatus",
    "actions",
  ];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];

  filter: ProposalFilterRequest;
  currentFilter: ProposalFilterRequest;
  company?: Company;

  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: Status[] = [];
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
  leadDetailUrl = "";
  isFromLeads = false;
  expandedProposalId: string | null = null;
  isFromPendingProposals: boolean = false;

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
      fromDate: subDays(startOfToday(), 730).toISOString(),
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
    this.leadDetailUrl = `/marketing/leads/${companyId}`;
    this.isFromLeads = history.state.isFromLeads;

    let fromDate = history.state.fromDate ?? subDays(startOfToday(), 730);
    let toDate = history.state.toDate ?? addDays(endOfToday(), 1);

    if (history.state.company) {
      this.company = history.state.company;
      this.filter = {
        companies: [this.company?.id!],
        fromDate: fromDate.toISOString(),
        toDate: toDate.toISOString(),
      };
      this.currentFilter = this.filter;
    } else {
      if (companyId) {
        this.filter = {
          companies: [this.company?.id!],
          fromDate: fromDate.toISOString(),
          toDate: toDate.toISOString(),
        };

        this.loadCompany(companyId);
      }
    }

    if (history.state.status !== undefined) {
      this.filter.statuses = [history.state.status];
    }

    if (history.state.clientStatus !== undefined) {
      this.filter.clientStatuses = [history.state.clientStatus];
    }

    if (history.state.isFromPendingProposals === true) {
      this.isFromPendingProposals = true;
    }
    this.filterForm = this.fb.group(
      {
        status: null,
        fromDate: new FormControl(fromDate),
        toDate: new FormControl(toDate),
      },
      { validators: dateRangeValidator() },
    );
    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });
    this.currentFilter = { ...this.filter };
    if (companyId) {
      this.getProposals();
    }

    this.invoiceLabel = this.getInvoiceLabel();
  }

  navigateToProposalDetail(event: Event, proposal: any): void {
    event.stopImmediatePropagation();
    const url = `companies/${this.company?.id}/proposals/${proposal.id}`;
    this.router.navigate([url], {
      state: { company: this.company, isFromLeads: false, proposal: proposal },
    });
  }

  isExpanded(proposal: any): string {
    return this.expandedProposalId === proposal.id ? "expanded" : "collapsed";
  }

  editStatus(event: Event, proposal: Proposal) {
    event.stopImmediatePropagation();
    if (this.canUpdateProposalStatus(proposal)) {
      this.openEditStatusDialog(proposal);
    }
  }

  openEditStatusDialog(proposal: Proposal): void {
    const dialogRef = this.dialog.open(StatusInputModalComponent, {
      width: "500px",
      data: {
        title: "Select Status",
        message: "",
        proposal: proposal,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        proposal.status = result.status;
        proposal.remarks = result.remarks;
        this.companyManager.updateProposalStatus(proposal).subscribe({
          next: () => {
            this.isLoading = false;
            this.getProposals();
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong please try again later";
          },
        });
      }
    });
  }

  loadCompany(companyId: string) {
    this.companyManager.getCompany(companyId).subscribe({
      next: (company) => {
        this.company = company;
        this.filter = {
          companies: [this.company?.id!],
          fromDate: subDays(startOfToday(), 365).toISOString(),
          toDate: addDays(endOfToday(), 30).toISOString(),
        };
        this.currentFilter = this.filter;
        this.getProposals();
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

  getProposals() {
    this.isLoading = true;
    this.companyManager
      .fetchAllProposals(this.currentFilter, this.pagination)
      .subscribe({
        next: (receipts) => {
          this.proposals = receipts || [];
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
    this.getProposals();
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
    this.getProposals();
    this.invoiceLabel = this.getInvoiceLabel();
  }

  onAddProposal() {
    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: {
        company: this.company,
        isEdit: false,
        isFromLeads: this.isFromLeads,
      },
    };

    const dialogRef = this.dialog.open(GenerateProposalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      this.getProposals();
    });
  }

  onUploadProposal() {
    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: {
        company: this.company,
        isEdit: false,
        isFromLeads: this.isFromLeads,
      },
    };

    const dialogRef = this.dialog.open(
      UploadProposalModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      this.getProposals();
    });
  }

  onReuploadProposal(proposal: Proposal) {
    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: { company: this.company, isEdit: true, proposal: proposal },
    };

    const dialogRef = this.dialog.open(
      UploadProposalModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      this.getProposals();
    });
  }

  modifyProposal(event: Event, proposal: Proposal) {
    event.stopImmediatePropagation();
    if (proposal.isUploaded) {
      this.onReuploadProposal(proposal);
    } else {
      if (proposal.proposalType === "Proforma") {
        this.onEditProformaInvoice(proposal);
      } else {
        this.editProposal(proposal);
      }
    }
  }

  editProposal(proposal: Proposal) {
    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: { company: this.company, isEdit: true, proposal: proposal },
    };

    const dialogRef = this.dialog.open(GenerateProposalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      this.getProposals();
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
    this.getProposals();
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
    const totalRecords = this.proposals.length;
    if (fromDate && toDate) {
      return `${totalRecords} proposals between ${formatDate(
        fromDate,
      )} and ${formatDate(toDate)}`;
    } else if (fromDate) {
      return `${totalRecords} proposals from ${formatDate(fromDate)}`;
    } else if (toDate) {
      return `${totalRecords} proposals till ${formatDate(toDate)}`;
    }

    return `${totalRecords} proposals`;
  }

  closeView() {
    this.showView = false;
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin"
    );
  }

  isPROAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "proadmin" ||
      this.role?.toLowerCase() === "accountingadmin" ||
      this.role?.toLowerCase() === "marketingadmin"
    );
  }

  isSuperAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin"
    );
  }

  downloadFile(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();
    this.isLoading = true;

    this.companyManager
      .fetchProposalUrl(this.company?.id, proposal.id)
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

  navigateToSignedProposal(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      width: "95vw",
      height: "95vh",
      data: { proposal: proposal, company: this.company },
    };

    const dialogRef = this.dialog.open(
      SignedProposalModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
      }
    });
  }

  navigateToSendProposal(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      width: "600px",
      data: { proposal: proposal, company: this.company },
    };

    const dialogRef = this.dialog.open(
      SendProposalModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
      }
    });
  }

  downloadSignedProposal(event: Event, proposal: Proposal) {
    event.stopImmediatePropagation();
    this.downloadSignedProposalFile(proposal);
  }

  // downloadFileFromURL(url: string) {
  //   const link = document.createElement("a");
  //   link.href = url;
  //   link.target = "_blank";
  //   link.click();
  // }

  downloadFileFromURL(url: string) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";

    // For Safari iOS, we need to do something different
    if (navigator.userAgent.match(/iPhone|iPad|iPod/i)) {
      // Solution for iOS
      window.open(url, "_blank");
      return;
    }

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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

  openConfirmDialog(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete the proposal ${proposal.proposalNumber}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.deleteProposal(proposal);
      }
    });
  }

  deleteProposal(proposal: Proposal): void {
    this.isLoading = true;
    this.companyManager.removeProposal(proposal.id).subscribe({
      next: () => {
        this.proposals = this.proposals?.filter(
          (inv) => inv?.id !== proposal?.id,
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

  getStatusColor(status: number | undefined): string | undefined {
    switch (status) {
      case 0:
        return "orange";
      case 1:
        return "green";
      case 2:
        return "red";
      case 3:
        return "grey";
      default:
        return undefined;
    }
  }

  getSendStatusColor(status: boolean): string | undefined {
    if (status) {
      return "green";
    } else {
      return "red";
    }
  }

  downloadSignedProposalFile(proposal: Proposal): void {
    this.isLoading = true;
    this.companyManager.fetchSignedProposalUrl(proposal?.id).subscribe({
      next: (url) => {
        this.downloadFileFromURL(url.url);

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

  isRowStriked(proposal: Proposal): boolean {
    return proposal.status === "3" || proposal.status === 3; // Example condition
  }

  getClientStatusColor(status: number | undefined): string | undefined {
    switch (status) {
      case 0:
        return "orange";
      case 1:
        return "green";
      case 2:
        return "red";
      case 3:
        return "grey";
      case 4:
        return "blue";
      default:
        return undefined;
    }
  }

  editClientStatus(event: Event, proposal: Proposal) {
    event.stopImmediatePropagation();
    if (this.isSuperAdmin() || this.isPROAdmin()) {
      this.openEditClientStatusDialog(proposal);
    }
  }

  openEditClientStatusDialog(proposal: Proposal): void {
    const dialogRef = this.dialog.open(ClientStatusModalComponent, {
      width: "500px",
      data: {
        title: "Select Client Status",
        message: "",
        proposal: proposal,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        proposal.clientStatus = result.clientStatus;
        proposal.clientRemarks = result.clientRemarks;
        this.companyManager.updateProposalClientStatus(proposal).subscribe({
          next: () => {
            this.isLoading = false;
            this.getProposals();
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong please try again later";
          },
        });
      }
    });
  }

  onAddProformaInvoice() {
    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: {
        company: this.company,
        isEdit: false,
        isFromLeads: this.isFromLeads,
      },
    };

    const dialogRef = this.dialog.open(ProformaModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      this.getProposals();
    });
  }

  private onEditProformaInvoice(proposal: Proposal) {
    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: {
        company: this.company,
        isEdit: true,
        isFromLeads: this.isFromLeads,
        proposal: proposal,
      },
    };

    const dialogRef = this.dialog.open(ProformaModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      this.getProposals();
    });
  }

  showAddProformaInvoice(): boolean {
    if (
      this.isAdmin() ||
      this.isPROAdmin() ||
      this.isSuperAdmin() ||
      this.role?.toLowerCase() === "employee"
    ) {
      return true;
    }
    return false;
  }

  showAddProposal(): boolean {
    if (this.isAdmin() || this.isPROAdmin() || this.isSuperAdmin()) {
      return true;
    }
    return false;
  }

  canEditProposal(proposal: Proposal): boolean {
    if (!proposal) return false;

    if (proposal.status === 1) {
      return false;
    }
    // Proforma → ANYONE can edit (no matter the role)
    if (proposal.proposalType === "Proforma") {
      return true;
    }

    // Normal proposals → keep your existing rule
    return (
      (this.isSuperAdmin() || this.isPROAdmin()) &&
      (proposal.status === 0 || proposal.status === 2)
    );
  }

  canUpdateProposalStatus(proposal: Proposal): boolean {
    if (!proposal) return false;

    if (this.isSuperAdmin()) {
      return true;
    }

    if (this.isPROAdmin() && proposal.proposalType === "Proforma") {
      return true;
    }

    return false;
  }

  getProposalAmount(proposal: Proposal): string {
    if (!proposal) return "0";

    let totalAmount = 0;

    if (proposal.items && proposal.items.length > 0) {
      totalAmount += proposal.items.reduce((sum, item) => {
        const amount = Number(item.amount) || 0;
        return sum + amount;
      }, 0);
    }

    if (proposal.otherItems && proposal.otherItems.length > 0) {
      totalAmount += proposal.otherItems.reduce((sum, item) => {
        const amount = Number(item.amount) || 0;
        return sum + amount;
      }, 0);
    }

    if (Boolean(proposal.isUSD)) {
      totalAmount = totalAmount * 3.6725;
    }
    return totalAmount.toFixed(2);
  }
}
