import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { NgIf, CommonModule } from "@angular/common";
import {
  Component,
  ElementRef,
  HostListener,
  inject,
  ViewChild,
} from "@angular/core";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatDialog } from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTooltipModule } from "@angular/material/tooltip";
import { Router, ActivatedRoute } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { subDays, startOfToday, endOfToday, addDays } from "date-fns";
import { animate, style, transition, trigger } from "@angular/animations";
import _ from "lodash";
import { map, Observable, startWith } from "rxjs";
import { dateRangeValidator } from "../../../app/common/validator";
import { Company } from "../../../app/model/company";
import { Pagination } from "../../../app/model/company-service";
import { Filter } from "../../../app/model/filter";
import { Proposal } from "../../../app/model/proposal";
import { Status } from "../../../app/model/service";
import { AuthService } from "../auth/auth.service";
import { GenerateProposalComponent } from "../companies/company-detail/proposals/generate-proposal/generate-proposal.component";
import { SendProposalModalComponent } from "../companies/company-detail/proposals/send-proposal-modal/send-proposal-modal.component";
import { SignedProposalModalComponent } from "../companies/company-detail/proposals/signed-proposal-modal/signed-proposal-modal.component";
import { StatusInputModalComponent } from "../companies/company-detail/proposals/status-input-modal/status-input-modal.component";
import { UploadProposalModalComponent } from "../companies/company-detail/proposals/upload-proposal-modal/upload-proposal-modal.component";
import { CompanyManager } from "../companies/company.manager";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";
import { formatDate } from "../company-services/list-services/list-services.component";
import { ClientStatusModalComponent } from "./client-status-modal/client-status-modal.component";
import { Lead } from "../../model/lead";
import { LeadManager } from "../marketing/leads/leads.manager";
import { EventBusService } from "../../common/event-bus-service";
import * as XLSX from "xlsx";
import { ProposalFilterRequest } from "../../model/proposal-filter-request";
import { ProformaModalComponent } from "../companies/company-detail/proposals/proforma-modal/proforma-modal.component";
import { round2 } from "../../common/number.format";

@Component({
  selector: "app-all-proposals",
  standalone: true,
  imports: [
    NgIf,
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatDatepickerModule,
    MatTableModule,
    MatInputModule,
    MatCardModule,
    NgbAlertModule,
    MatProgressBarModule,
    MatSelectModule,
    MatIcon,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatAutocompleteModule,
    MatPaginatorModule,
    MatTooltipModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
  ],
  templateUrl: "./all-proposals.component.html",
  styleUrl: "./all-proposals.component.scss",
  animations: [
    trigger("filterSlide", [
      transition(":enter", [
        style({ opacity: 0, transform: "translateY(-8px)" }),
        animate(
          "160ms ease-out",
          style({ opacity: 1, transform: "translateY(0)" }),
        ),
      ]),
      transition(":leave", [
        animate(
          "120ms ease-in",
          style({ opacity: 0, transform: "translateY(-8px)" }),
        ),
      ]),
    ]),
    trigger("drawerFade", [
      transition(":enter", [
        style({ opacity: 0 }),
        animate("180ms ease-out", style({ opacity: 1 })),
      ]),
      transition(":leave", [animate("140ms ease-in", style({ opacity: 0 }))]),
    ]),
    trigger("drawerSlide", [
      transition(":enter", [
        style({ transform: "translateX(100%)" }),
        animate("200ms ease-out", style({ transform: "translateX(0)" })),
      ]),
      transition(":leave", [
        animate("160ms ease-in", style({ transform: "translateX(100%)" })),
      ]),
    ]),
  ],
})
export class AllProposalsComponent {
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("leadInput") leadInput?: ElementRef<HTMLInputElement>;
  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("clientStatusInput")
  clientStatusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("searchInput") searchInput?: ElementRef<HTMLInputElement>;
  @ViewChild("typeInput") typeInput?: ElementRef<HTMLInputElement>;

  // ── State ──────────────────────────────────────────────────────
  filterForm: FormGroup;
  isFilterPanelOpen = false;
  proposals: Proposal[] = [];
  isLoading = false;

  // Slim column list — prose fields live in the drawer
  displayedColumns: string[] = [
    "client",
    "number",
    "type",
    "proposalDate",
    "amount",
    "status",
    "clientStatus",
    "sendStatus",
    "actions",
  ];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];

  filter: ProposalFilterRequest;
  currentFilter: ProposalFilterRequest;
  company?: Company;

  // Drawer
  selectedProposal: Proposal | null = null;

  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  filteredClientStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: Status[] = [];
  selectedClientStatuses: Status[] = [];

  filteredTypes: Observable<string[]> = new Observable<string[]>();
  selectedTypes: string[] = [];
  types: string[] = [
    "Auditing",
    "Accounting",
    "Proforma",
    "Corporate Tax Registration",
    "Corporate Tax Filing",
    "VAT Registration",
    "VAT Filing",
    "Accounts Review",
    "Transfer Pricing",
    "TRC",
    "Business Setup",
    "Liquidation",
    "UBO",
    "Assurance Engagement",
    "Other",
  ];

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
  isSidebarOpen = false;
  appliedFilters: Filter[] = [];

  proposalLabel?: string | null = null;
  showLeadOnly = false;
  showSentProposalOnly = false;
  isFromLeads = false;

  companies: Company[] = [];
  leads: Lead[] = [];
  selectedCompanies: Company[] = [];
  selectedLeads: Lead[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();
  filteredLeads: Observable<Lead[]> = new Observable<Lead[]>();
  searchTerm?: string;

  statuses: Status[] = [
    { name: "In Review", type: "0" },
    { name: "Approved", type: "1" },
    { name: "Changes requested", type: "2" },
    { name: "Cancelled", type: "3" },
  ];

  clientStatuses: Status[] = [
    { name: "Waiting", type: "0" },
    { name: "Approved", type: "1" },
    { name: "Conditionally Approved", type: "4" },
    { name: "On hold", type: "2" },
    { name: "Cancelled", type: "3" },
  ];

  // ── Form accessors ─────────────────────────────────────────────
  get companyInputControl(): FormControl {
    return this.filterForm?.get("companyInput") as FormControl;
  }
  get leadInputControl(): FormControl {
    return this.filterForm?.get("leadInput") as FormControl;
  }
  get statusInputControl(): FormControl {
    return this.filterForm?.get("statusInput") as FormControl;
  }
  get clientStatusInputControl(): FormControl {
    return this.filterForm?.get("clientStatusInput") as FormControl;
  }
  get typeInputControl(): FormControl {
    return this.filterForm?.get("typeInput") as FormControl;
  }

  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private leadManager: LeadManager,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private eventBus: EventBusService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId || null;

    this.filter = {
      companies: [],
      fromDate: subDays(startOfToday(), 90).toISOString(),
      toDate: addDays(endOfToday(), 1).toISOString(),
    };
    this.currentFilter = this.filter;

    this.filterForm = this.fb.group(
      { companyInput: [""], leadInput: [""] },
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

  // Close drawer on Escape
  @HostListener("document:keydown.escape")
  onEscape() {
    if (this.selectedProposal) this.closeDetailDrawer();
  }

  ngOnInit(): void {
    let fromDate = history.state.fromDate ?? subDays(startOfToday(), 365);
    let toDate = history.state.toDate ?? addDays(endOfToday(), 1);

    if (history.state.status !== undefined) {
      this.selectedStatuses = this.statuses.filter(
        (s) => s.type === history.state.status.toString(),
      );
    }
    if (history.state.clientStatus !== undefined) {
      this.selectedClientStatuses = this.clientStatuses.filter(
        (s) => s.type === history.state.clientStatus.toString(),
      );
    }
    if (history.state.type !== undefined) {
      this.selectedTypes = this.types.filter(
        (t) => t === history.state.type.toString(),
      );
    }

    this.showLeadOnly = history.state.showLeadOnly ?? false;
    this.showSentProposalOnly = history.state.showSentProposalOnly ?? false;

    this.filterForm = this.fb.group(
      {
        companyInput: [""],
        leadInput: [""],
        fromDate: new FormControl(fromDate),
        toDate: new FormControl(toDate),
        statusInput: [""],
        clientStatusInput: [""],
        typeInput: [""],
      },
      { validators: dateRangeValidator() },
    );

    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });
    this.currentFilter = { ...this.filter };

    this.getProposals();
    this.proposalLabel = this.getProposalLabel();
    this.loadCompanies();
    this.loadLeads();

    this.filteredStatuses = this.statusInputControl.valueChanges.pipe(
      startWith(""),
      map((v) => this._filterStatuses(v)),
    );
    this.filteredClientStatuses =
      this.clientStatusInputControl.valueChanges.pipe(
        startWith(""),
        map((v) => this._filterClientStatuses(v)),
      );
    this.filteredTypes = this.typeInputControl.valueChanges.pipe(
      startWith(""),
      map((v) => this._filterTypes(v)),
    );
  }

  // ── Drawer ─────────────────────────────────────────────────────
  openDetailDrawer(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();
    this.selectedProposal = proposal;
  }

  closeDetailDrawer(): void {
    this.selectedProposal = null;
  }

  // ── Status helpers ─────────────────────────────────────────────
  getStatusClass(status: number | string | boolean | undefined): string {
    switch (Number(status)) {
      case 0:
        return "status-in-review";
      case 1:
        return "status-approved";
      case 2:
        return "status-changes";
      case 3:
        return "status-cancelled";
      default:
        return "status-in-review";
    }
  }

  getClientStatusClass(status: number | string | boolean | undefined): string {
    switch (Number(status)) {
      case 0:
        return "status-waiting";
      case 1:
        return "status-approved";
      case 2:
        return "status-on-hold";
      case 3:
        return "status-cancelled";
      case 4:
        return "status-cond";
      default:
        return "status-waiting";
    }
  }

  getProposalStatusText(status?: boolean | number | string): string {
    switch (Number(status)) {
      case 0:
        return "In Review";
      case 1:
        return "Approved";
      case 2:
        return "Changes Requested";
      case 3:
        return "Cancelled";
      default:
        return "—";
    }
  }

  getClientStatusText(status: boolean | number | string | undefined): string {
    switch (Number(status)) {
      case 0:
        return "Waiting";
      case 1:
        return "Approved";
      case 2:
        return "On Hold";
      case 3:
        return "Cancelled";
      case 4:
        return "Cond. Approved";
      default:
        return "—";
    }
  }

  // ── Edit status ────────────────────────────────────────────────
  editStatus(event: Event, proposal: Proposal) {
    event.stopImmediatePropagation();
    if (this.canUpdateProposalStatus(proposal)) {
      this.openEditStatusDialog(proposal);
    }
  }

  editClientStatus(event: Event, proposal: Proposal) {
    event.stopImmediatePropagation();
    if (this.isSuperAdmin() || this.isPROAdmin()) {
      this.openEditClientStatusDialog(proposal);
    }
  }

  openEditStatusDialog(proposal: Proposal): void {
    const ref = this.dialog.open(StatusInputModalComponent, {
      width: "500px",
      data: { title: "Select Status", message: "", proposal },
    });
    ref.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        proposal.status = result.status;
        proposal.remarks = result.remarks;
        this.companyManager.updateProposalStatus(proposal).subscribe({
          next: () => {
            this.isLoading = false;
            this.eventBus.emit({ type: "UPDATE_PROPOSAL_COUNT" });
            this.getProposals();
          },
          error: (err) => {
            this.isLoading = false;
            this.alertMessage = err.message || "Something went wrong";
          },
        });
      }
    });
  }

  openEditClientStatusDialog(proposal: Proposal): void {
    const ref = this.dialog.open(ClientStatusModalComponent, {
      width: "500px",
      data: { title: "Select Client Status", message: "", proposal },
    });
    ref.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        proposal.clientStatus = result.clientStatus;
        proposal.clientRemarks = result.clientRemarks;
        this.companyManager.updateProposalClientStatus(proposal).subscribe({
          next: () => {
            this.isLoading = false;
            this.getProposals();
          },
          error: (err) => {
            this.isLoading = false;
            this.alertMessage = err.message || "Something went wrong";
          },
        });
      }
    });
  }

  // ── Data loading ───────────────────────────────────────────────
  getProposals() {
    this.getAppliedFilters();
    this.isLoading = true;
    this.currentFilter = this.getCurrentFilterValues();
    const fetch$ = this.isMarketingAdmin()
      ? this.companyManager.fetchProposalForMarketingAdmin(
          this.currentFilter,
          this.pagination,
        )
      : this.companyManager.fetchAllProposals(
          this.currentFilter,
          this.pagination,
        );

    fetch$.subscribe({
      next: (proposals) => {
        this.proposals = proposals || [];
        this.isLoading = false;
        this.proposalLabel = this.getProposalLabel();
      },
      error: (err) => {
        this.isLoading = false;
        this.alertMessage = err.message || "Something went wrong";
      },
    });
  }

  loadCompanies() {
    this.companyManager.getAllCompanies().subscribe({
      next: (res) => {
        this.companies = res.data || [];
        this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
          startWith(""),
          map((v) => this._filterCompanies(v)),
        );
      },
      error: (err) => {
        this.alertMessage = err.message;
      },
    });
  }

  loadLeads() {
    this.leadManager.getLeads().subscribe({
      next: (res) => {
        this.leads = res.data || [];
        this.filteredLeads = this.leadInputControl.valueChanges.pipe(
          startWith(""),
          map((v) => this._filterLeads(v)),
        );
      },
      error: (err) => {
        this.alertMessage = err.message;
      },
    });
  }

  // ── Filter panel ───────────────────────────────────────────────
  togglePanel() {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
  }

  applyFilter() {
    this.isFilterPanelOpen = false;
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.getProposals();
    this.proposalLabel = this.getProposalLabel();
  }

  clearFilter() {
    this.filterForm?.reset({
      companyInput: "",
      leadInput: "",
      fromDate: null,
      toDate: null,
      statusInput: "",
      clientStatusInput: "",
      typeInput: "",
    });
    this.searchTerm = "";
    if (this.searchInput) this.searchInput.nativeElement.value = "";
    this.selectedCompanies = [];
    this.selectedLeads = [];
    this.selectedStatuses = [];
    this.selectedClientStatuses = [];
    this.selectedTypes = [];
    this.currentFilter = { ...this.filter };
    this.getProposals();
    this.proposalLabel = this.getProposalLabel();
  }

  isFilterChanged(): boolean {
    return _.isEqual(this.currentFilter, this.filter);
  }

  getCurrentFilterValues(): ProposalFilterRequest {
    const companyIds = this.selectedCompanies
      .map((c) => c.id)
      .filter((id): id is string => !!id);
    const leadIds = this.selectedLeads
      .map((l) => l.id)
      .filter((id): id is string => !!id);

    return {
      fromDate: this.filterForm?.get("fromDate")?.value || null,
      toDate: this.filterForm?.get("toDate")?.value || null,
      companies: [...companyIds, ...leadIds],
      statuses: this.selectedStatuses
        .map((s) => Number(s.type))
        .filter((n) => !isNaN(n)) as number[],
      clientStatuses: this.selectedClientStatuses
        .map((s) => Number(s.type))
        .filter((n) => !isNaN(n)) as number[],
      proposalNumber: this.searchTerm || null,
      types: this.selectedTypes,
      showLeadOnly: this.showLeadOnly,
      showSentProposalOnly: this.showSentProposalOnly,
    };
  }

  compareStartAndEndDates() {
    const from = this.filterForm.get("fromDate")?.value;
    const to = this.filterForm.get("toDate")?.value;
    const valid = !from || !to || new Date(from) <= new Date(to);
    if (!valid) {
      this.filterForm.get("fromDate")?.setErrors({ dateInvalid: true });
      this.filterForm.get("toDate")?.setErrors({ dateInvalid: true });
    } else {
      this.filterForm.get("fromDate")?.setErrors(null);
      this.filterForm.get("toDate")?.setErrors(null);
    }
  }

  // ── Label / export ─────────────────────────────────────────────
  getProposalLabel(): string {
    const { fromDate, toDate } = this.currentFilter;
    const n = this.proposals.length;
    if (fromDate && toDate)
      return `${n} proposals · ${formatDate(fromDate)} – ${formatDate(toDate)}`;
    if (fromDate) return `${n} proposals from ${formatDate(fromDate)}`;
    if (toDate) return `${n} proposals until ${formatDate(toDate)}`;
    return `${n} proposals`;
  }

  getAllProposalAndExport() {
    this.exportToExcel(this.proposals || []);
  }

  exportToExcel(proposals: Proposal[]) {
    const rows = proposals.map((p) => ({
      company: p.company ? p.company.name : (p.lead?.name ?? ""),
      number: p.proposalNumber ?? "",
      type: p.proposalType ?? "Auditing",
      amount: this.getProposalAmount(p) ?? "",
      date: formatDate(p.proposalDate ?? "") ?? "",
      period: p.period ?? "",
      scope: p.scope ?? "",
      objective: p.objective ?? "",
      status: this.getProposalStatusText(p.status),
      remarks: p.remarks ?? "",
      clientStatus: this.getClientStatusText(p.clientStatus),
      clientRemarks: p.clientRemarks ?? "",
      sendStatus: p.hasProposalSend ? "Sent" : "Not sent",
    }));

    const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);
    XLSX.utils.sheet_add_aoa(ws, [[this.proposalLabel]], { origin: "A1" });
    const headers = [
      "Company",
      "Number",
      "Type",
      "Amount",
      "Proposal Date",
      "Period",
      "Scope",
      "Objective",
      "Status",
      "Remarks",
      "Client Status",
      "Cancellation Reason",
      "Send Status",
    ];
    XLSX.utils.sheet_add_aoa(ws, [headers], { origin: "A2" });
    XLSX.utils.sheet_add_aoa(
      ws,
      rows.map((d) => Object.values(d)),
      { origin: "A3" },
    );
    ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } }];
    ws["!cols"] = [
      { wch: 50 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 40 },
      { wch: 40 },
      { wch: 40 },
      { wch: 15 },
      { wch: 25 },
      { wch: 15 },
      { wch: 40 },
      { wch: 15 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Proposals");
    XLSX.writeFile(wb, `proposals-${new Date().toISOString()}.xlsx`);
  }

  // ── Amount ─────────────────────────────────────────────────────
  getProposalAmount(proposal: Proposal): number {
    if (!proposal) return 0;
    let total = 0;
    if (proposal.items?.length)
      total += proposal.items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
    if (proposal.otherItems?.length)
      total += proposal.otherItems.reduce(
        (s, i) => s + (Number(i.amount) || 0),
        0,
      );
    if (Boolean(proposal.isUSD)) total *= 3.6725;
    return round2(total);
  }

  // ── Row actions ────────────────────────────────────────────────
  modifyProposal(event: Event, proposal: Proposal) {
    event.stopImmediatePropagation();
    if (proposal.isUploaded) {
      this.onReuploadProposal(proposal);
    } else if (proposal.proposalType === "Proforma") {
      this.onEditProformaInvoice(proposal);
    } else {
      this.editProposal(proposal);
    }
  }

  editProposal(proposal: Proposal) {
    const entity = proposal.company ?? proposal.lead;
    const ref = this.dialog.open(GenerateProposalComponent, {
      maxWidth: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: { isEdit: true, proposal, company: entity },
    });
    ref.afterClosed().subscribe(() => this.getProposals());
  }

  onReuploadProposal(proposal: Proposal) {
    const entity = proposal.company ?? proposal.lead;
    const ref = this.dialog.open(UploadProposalModalComponent, {
      width: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: { company: entity, isEdit: true, proposal },
    });
    ref.afterClosed().subscribe(() => this.getProposals());
  }

  private onEditProformaInvoice(proposal: Proposal) {
    const ref = this.dialog.open(ProformaModalComponent, {
      width: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: {
        company: this.company,
        isEdit: true,
        isFromLeads: this.isFromLeads,
        proposal,
      },
    });
    ref.afterClosed().subscribe(() => this.getProposals());
  }

  navigateToSignedProposal(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();
    const entity = proposal.company ?? proposal.lead;
    const ref = this.dialog.open(SignedProposalModalComponent, {
      width: "95vw",
      height: "95vh",
      data: { proposal, company: entity, lead: proposal.lead },
    });
    ref.afterClosed().subscribe(() => {});
  }

  navigateToSendProposal(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();
    const entity = proposal.company ?? proposal.lead;
    const ref = this.dialog.open(SendProposalModalComponent, {
      width: "600px",
      data: { proposal, company: entity },
    });
    ref.afterClosed().subscribe(() => {});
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
        error: (err) => {
          this.isLoading = false;
          this.alertMessage = err.message;
        },
      });
  }

  downloadSignedProposal(event: Event, proposal: Proposal) {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager.fetchSignedProposalUrl(proposal?.id).subscribe({
      next: (url) => {
        this.isLoading = false;
        this.downloadFileFromURL(url.url);
      },
      error: (err) => {
        this.isLoading = false;
        this.alertMessage = err.message;
      },
    });
  }

  downloadFileFromURL(url: string) {
    if (navigator.userAgent.match(/iPhone|iPad|iPod/i)) {
      window.open(url, "_blank");
      return;
    }
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  openConfirmDialog(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm delete",
        message: `Delete proposal ${proposal.proposalNumber}? This cannot be undone.`,
      },
    });
    ref.afterClosed().subscribe((ok) => {
      if (ok) this.deleteProposal(proposal);
    });
  }

  deleteProposal(proposal: Proposal): void {
    this.isLoading = true;
    this.companyManager.removeProposal(proposal.id).subscribe({
      next: () => {
        this.proposals = this.proposals.filter((p) => p?.id !== proposal?.id);
        if (this.selectedProposal?.id === proposal.id)
          this.selectedProposal = null;
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        this.alertMessage = err.message;
      },
    });
  }

  navigateToProposalDetail(event: Event, proposal: any): void {
    event.stopImmediatePropagation();
    const url = `companies/${this.company?.id}/proposals/${proposal.id}`;
    this.router.navigate([url], {
      state: {
        company: this.company,
        isFromLeads: false,
        proposal,
        isFromAllProposals: true,
      },
    });
  }

  // ── Role helpers ───────────────────────────────────────────────
  isSuperAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin"
    );
  }
  isPROAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "proadmin" ||
      this.role?.toLowerCase() === "accountingadmin" ||
      this.role?.toLowerCase() === "marketingadmin"
    );
  }
  isMarketingAdmin(): boolean {
    return this.role?.toLowerCase() === "marketingadmin";
  }

  canEditProposal(proposal: Proposal): boolean {
    if (!proposal || proposal.status === 1) return false;
    if (proposal.proposalType === "Proforma") return true;
    return (
      (this.isSuperAdmin() || this.isPROAdmin()) &&
      (proposal.status === 0 || proposal.status === 2)
    );
  }

  canUpdateProposalStatus(proposal: Proposal): boolean {
    if (!proposal) return false;
    if (this.isSuperAdmin()) return true;
    if (this.isPROAdmin() && proposal.proposalType === "Proforma") return true;
    return false;
  }

  isRowStriked(proposal: Proposal): boolean {
    return proposal.clientStatus === "3" || proposal.clientStatus === 3;
  }

  // ── Search ─────────────────────────────────────────────────────
  searchViaProposalNumber(event: Event) {
    const input = event.target as HTMLInputElement;
    this.searchTerm = input.value.trim().toLowerCase();
    if (this.searchTerm.length >= 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.currentFilter.proposalNumber = this.searchTerm;
      this.currentFilter.fromDate = null;
      this.currentFilter.toDate = null;
    } else if (!this.searchTerm.length) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.currentFilter.proposalNumber = null;
    }
    this.getProposals();
  }

  clearSearch(input: HTMLInputElement) {
    this.searchTerm = "";
    input.value = "";
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.currentFilter.proposalNumber = null;
    this.getProposals();
  }

  closeAlert() {
    this.alertMessage = null;
  }

  // ── Applied filters display ────────────────────────────────────
  getAppliedFilters(): Filter[] {
    this.appliedFilters = [];
    if (this.selectedCompanies.length) {
      const names = this.selectedCompanies
        .map((sc) => this.companies.find((c) => c.id === sc.id)?.name ?? "")
        .filter(Boolean);
      this.appliedFilters.push({ key: "Companies", value: names });
    }
    if (this.selectedLeads.length) {
      const names = this.selectedLeads
        .map((sl) => this.leads.find((l) => l.id === sl.id)?.name ?? "")
        .filter(Boolean);
      this.appliedFilters.push({ key: "Leads", value: names });
    }
    if (this.selectedClientStatuses.length) {
      const names = this.selectedClientStatuses
        .map(
          (sl) => this.clientStatuses.find((l) => l.id === sl.id)?.name ?? "",
        )
        .filter(Boolean);
      this.appliedFilters.push({ key: "Client Statuses", value: names });
    }
    if (this.selectedStatuses.length) {
      const names = this.selectedStatuses
        .map((sl) => this.statuses.find((l) => l.id === sl.id)?.name ?? "")
        .filter(Boolean);
      this.appliedFilters.push({ key: "Statuses", value: names });
    }

    if (this.selectedTypes.length) {
      const names = this.selectedTypes
        .map((sl) => this.types.find((l) => l === sl) ?? "")
        .filter(Boolean);
      this.appliedFilters.push({ key: "Types", value: names });
    }
    return this.appliedFilters;
  }

  // ── Filter autocomplete ────────────────────────────────────────
  private _filterStatuses(value: string | Status): Status[] {
    const v =
      typeof value === "string"
        ? value.toLowerCase()
        : ((value as Status)?.name?.toLowerCase() ?? "");
    return this.statuses.filter((s) => s.name?.toLowerCase().includes(v));
  }

  selectStatus(event: MatAutocompleteSelectedEvent): void {
    const found = this.statuses.find(
      (s) =>
        s.name?.toLowerCase().trim() ===
        event.option.viewValue.toLowerCase().trim(),
    );
    if (found && !this.selectedStatuses.includes(found))
      this.selectedStatuses.push(found);
    this.statusInputControl.setValue("");
    if (this.statusInput) {
      this.statusInput.nativeElement.value = "";
      this.statusInput.nativeElement.blur();
      this.statusInput.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeStatus(status: Status): void {
    this.statusInput?.nativeElement?.blur();
    const i = this.selectedStatuses.indexOf(status);
    if (i >= 0) this.selectedStatuses.splice(i, 1);
    if (!this.selectedStatuses.length) this.currentFilter.statuses = [];
  }

  private _filterClientStatuses(value: string | Status): Status[] {
    const v =
      typeof value === "string"
        ? value.toLowerCase()
        : ((value as Status)?.name?.toLowerCase() ?? "");
    return this.clientStatuses.filter((s) => s.name?.toLowerCase().includes(v));
  }

  selectClientStatus(event: MatAutocompleteSelectedEvent): void {
    const found = this.clientStatuses.find(
      (s) =>
        s.name?.toLowerCase().trim() ===
        event.option.viewValue.toLowerCase().trim(),
    );
    if (found && !this.selectedClientStatuses.includes(found))
      this.selectedClientStatuses.push(found);
    this.clientStatusInputControl.setValue("");
    if (this.clientStatusInput) {
      this.clientStatusInput.nativeElement.value = "";
      this.clientStatusInput.nativeElement.blur();
      this.clientStatusInput.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeClientStatus(status: Status): void {
    this.clientStatusInput?.nativeElement?.blur();
    const i = this.selectedClientStatuses.indexOf(status);
    if (i >= 0) this.selectedClientStatuses.splice(i, 1);
    if (!this.selectedClientStatuses.length)
      this.currentFilter.clientStatuses = [];
  }

  private _filterCompanies(value: string | Company): Company[] {
    const v =
      typeof value === "string"
        ? value.toLowerCase()
        : ((value as Company)?.name?.toLowerCase() ?? "");
    return this.companies.filter((c) => c.name?.toLowerCase().includes(v));
  }

  selectCompany(event: MatAutocompleteSelectedEvent): void {
    const found = this.companies.find(
      (c) => c.name.trim() === event.option.viewValue.trim(),
    );
    if (found && !this.selectedCompanies.includes(found))
      this.selectedCompanies.push(found);
    this.companyInputControl.setValue("");
    if (this.companyInput) {
      this.companyInput.nativeElement.value = "";
      this.companyInput.nativeElement.blur();
      this.companyInput.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeCompany(company: Company): void {
    this.companyInput?.nativeElement?.blur();
    const i = this.selectedCompanies.indexOf(company);
    if (i >= 0) this.selectedCompanies.splice(i, 1);
    if (!this.selectedCompanies.length) this.currentFilter.companies = [];
  }

  private _filterLeads(value: string | Lead): Lead[] {
    const v =
      typeof value === "string"
        ? value.toLowerCase()
        : ((value as Lead)?.name?.toLowerCase() ?? "");
    return this.leads.filter((l) => l.name?.toLowerCase().includes(v));
  }

  selectLead(event: MatAutocompleteSelectedEvent): void {
    const found = this.leads.find(
      (l) => l.name.trim() === event.option.viewValue.trim(),
    );
    if (found && !this.selectedLeads.includes(found))
      this.selectedLeads.push(found);
    this.leadInputControl.setValue("");
    if (this.leadInput) {
      this.leadInput.nativeElement.value = "";
      this.leadInput.nativeElement.blur();
      this.leadInput.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeLead(lead: Lead): void {
    this.leadInput?.nativeElement?.blur();
    const i = this.selectedLeads.indexOf(lead);
    if (i >= 0) this.selectedLeads.splice(i, 1);
    if (!this.selectedLeads.length) this.currentFilter.leads = [];
  }

  private _filterTypes(value: string): string[] {
    const v = typeof value === "string" ? value.toLowerCase() : "";
    return this.types.filter((t) => t.toLowerCase().includes(v));
  }

  selectType(event: MatAutocompleteSelectedEvent): void {
    const found = this.types.find(
      (t) => t.trim() === event.option.viewValue.trim(),
    );
    if (found && !this.selectedTypes.includes(found))
      this.selectedTypes.push(found);
    this.typeInputControl.setValue("");
    if (this.typeInput) {
      this.typeInput.nativeElement.value = "";
      this.typeInput.nativeElement.blur();
      this.typeInput.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeType(type: string): void {
    this.typeInput?.nativeElement?.blur();
    const i = this.selectedTypes.indexOf(type);
    if (i >= 0) this.selectedTypes.splice(i, 1);
    if (!this.selectedTypes.length) this.currentFilter.types = [];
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
}
