import { NgIf, CommonModule } from "@angular/common";
import { Component, ElementRef, inject } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatDialog } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatTableModule } from "@angular/material/table";
import { Router, ActivatedRoute } from "@angular/router";
import {
  BreadcrumbComponent,
  BreadcrumbItemComponent,
  SidebarService,
} from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { CompanyManager } from "../../../company.manager";
import { GenerateProposalComponent } from "../generate-proposal/generate-proposal.component";
import { ProformaModalComponent } from "../proforma-modal/proforma-modal.component";
import { SendProposalModalComponent } from "../send-proposal-modal/send-proposal-modal.component";
import { SignedProposalModalComponent } from "../signed-proposal-modal/signed-proposal-modal.component";
import { UploadProposalModalComponent } from "../upload-proposal-modal/upload-proposal-modal.component";
import { Subscription } from "rxjs";
import { Company } from "../../../../../model/company";
import { Proposal } from "../../../../../model/proposal";
import { AuthService } from "../../../../auth/auth.service";
import { ConfirmDialogComponent } from "../../../../confirm-dialog/confirm-dialog.component";
import { ClientStatusModalComponent } from "../../../../all-proposals/client-status-modal/client-status-modal.component";
import { StatusInputModalComponent } from "../status-input-modal/status-input-modal.component";
import { EventBusService } from "../../../../../common/event-bus-service";
import { ProposalSendLog } from "../../../../../model/proposal-send-log";
import {
  LogActivityModalComponent,
  LogActivityResult,
} from "./log-activity-modal/log-activity-modal.component";

import { SendLogPanelComponent } from "./send-log-panel/send-log-panel.component";
import {
  FollowUpEmailModalComponent,
  FollowUpEmailResult,
} from "./send-log-panel/follow-up-email-modal.component";

@Component({
  selector: "app-proposal-detail",
  standalone: true,
  imports: [
    NgIf,
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatProgressBarModule,
    MatTableModule,
    NgbAlertModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    SendLogPanelComponent,
  ],
  templateUrl: "./proposal-detail.component.html",
  styleUrl: "./proposal-detail.component.scss",
})
export class ProposalDetailComponent {
  proposal: Proposal | null = null;
  company?: Company;
  isLoading = false;
  alertMessage: string | null = null;

  role: string | null = null;
  companyDetailUrl = "";
  proposalsUrl = "";

  itemColumns = ["item", "quantity", "rate", "amount"];
  workColumns = ["work", "noOfTransactions"];

  dialog = inject(MatDialog);

  private el = inject(ElementRef);

  get maxWidth(): number {
    return this.el.nativeElement.offsetWidth - 32;
  }

  get maxHeight(): number {
    return window.innerHeight - 100;
  }

  isFromAllProposals = false;
  private sidebarService = inject(SidebarService);
  private sub = new Subscription();
  isSidebarVisible = true;
  sendLogs: ProposalSendLog[] = [];
  sendLogsLoading = false;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private companyManager: CompanyManager,
    private authService: AuthService,
    private eventBus: EventBusService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;

    window.addEventListener("resize", () => {
      console.log(
        "Window resized, new dimensions:",
        window.innerWidth,
        window.innerHeight,
      );
      // this.maxHeight = window.innerHeight - 100;
      // this.maxWidth = window.innerWidth - 200;
    });
  }

  ngOnInit(): void {
    const companyId = this.route.snapshot.paramMap.get("companyId");
    const proposalId = this.route.snapshot.paramMap.get("proposalId");

    // Try to get the proposal from router state first (passed from listing)
    if (history.state?.proposal) {
      this.proposal = history.state.proposal;
      this.company = history.state.company;
      this.isFromAllProposals = history.state.isFromAllProposals || false;
    }

    if (companyId && !this.company) {
      this.loadCompany(companyId);
    }

    this.companyDetailUrl = `/companies/${this.company?.id ?? companyId}`;
    this.proposalsUrl = `/companies/${this.company?.id ?? companyId}/proposals`;

    this.sub = this.sidebarService.sidebarState$.subscribe((state: any) => {
      if (state.visible !== undefined) {
        this.isSidebarVisible =
          state.visible === true || state.visible === "toggle" ? true : false;
      }
      if (state.toggle != undefined) {
        this.isSidebarVisible = state.toggle === "unfoldable" ? true : false;
      }
    });

    if (proposalId) {
      this.loadProposal(proposalId);
      this.loadSendLogs(proposalId);
    }
  }

  loadProposal(proposalId: string): void {
    this.isLoading = true;
    this.companyManager.fetchProposalById(proposalId).subscribe({
      next: (proposal) => {
        this.proposal = proposal;
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage = error.message || "Could not load proposal.";
      },
    });
  }

  loadCompany(companyId: string): void {
    this.companyManager.getCompany(companyId).subscribe({
      next: (company) => {
        this.company = company;
      },
    });
  }

  goBack(): void {
    this.router.navigate([this.proposalsUrl]);
  }

  // ── Status helpers ──────────────────────────────────────────────
  getStatusLabel(status: any): string {
    switch (+status) {
      case 0:
        return "In Review";
      case 1:
        return "Approved";
      case 2:
        return "Changes Requested";
      case 3:
        return "Cancelled";
      default:
        return "In Review";
    }
  }

  getStatusClass(status: any): string {
    switch (+status) {
      case 0:
        return "status-review";
      case 1:
        return "status-approved";
      case 2:
        return "status-changes";
      case 3:
        return "status-cancelled";
      default:
        return "status-review";
    }
  }

  getClientStatusLabel(status: any): string {
    switch (+status) {
      case 0:
        return "Waiting";
      case 1:
        return "Approved";
      case 2:
        return "On Hold";
      case 3:
        return "Cancelled";
      case 4:
        return "Conditionally Approved";
      default:
        return "Waiting";
    }
  }

  getClientStatusClass(status: any): string {
    switch (+status) {
      case 0:
        return "client-waiting";
      case 1:
        return "client-approved";
      case 2:
        return "client-hold";
      case 3:
        return "client-cancelled";
      case 4:
        return "client-conditional";
      default:
        return "client-waiting";
    }
  }

  getProposalTypeClass(type: string | undefined): string {
    if (!type) return "type-default";
    if (type.toLowerCase() === "auditing") return "type-auditing";
    if (type.toLowerCase() === "proforma") return "type-proforma";
    return "type-default";
  }

  // ── Amount ──────────────────────────────────────────────────────
  getProposalAmount(proposal: Proposal): number {
    let total = 0;
    proposal.items?.forEach((i) => (total += Number(i.amount) || 0));
    proposal.otherItems?.forEach((i) => (total += Number(i.amount) || 0));
    return total;
  }

  getProposalAmountAED(proposal: Proposal): number {
    return this.getProposalAmount(proposal) * 3.6725;
  }

  // ── Role checks ─────────────────────────────────────────────────
  isAdmin(): boolean {
    return this.role === "admin" || this.role === "restrictedadmin";
  }

  isPROAdmin(): boolean {
    return (
      this.role === "proadmin" ||
      this.role === "accountingadmin" ||
      this.role === "marketingadmin"
    );
  }

  isSuperAdmin(): boolean {
    return this.role === "superadmin" || this.role === "hr&marketingadmin";
  }

  canEditProposal(proposal: Proposal): boolean {
    if (!proposal || proposal.status === 1) return false;
    if (proposal.proposalType === "Proforma") return true;
    return (
      (this.isSuperAdmin() || this.isPROAdmin()) &&
      (proposal.status === 0 || proposal.status === 2)
    );
  }

  // ── Actions ─────────────────────────────────────────────────────
  modifyProposal(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();
    if (proposal.isUploaded) {
      this.openUploadDialog(proposal, true);
    } else if (proposal.proposalType === "Proforma") {
      this.openProformaDialog(proposal, true);
    } else {
      this.openGenerateDialog(proposal, true);
    }
  }

  private openGenerateDialog(proposal: Proposal | null, isEdit: boolean): void {
    const ref = this.dialog.open(GenerateProposalComponent, {
      maxWidth: this.isSidebarVisible
        ? `${this.maxWidth - 300}px`
        : `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: { company: this.company, isEdit, proposal },
    });
    ref.afterClosed().subscribe(() => {
      if (proposal?.id) this.loadProposal(String(proposal.id));
    });
  }

  private openUploadDialog(proposal: Proposal, isEdit: boolean): void {
    const ref = this.dialog.open(UploadProposalModalComponent, {
      maxWidth: this.isSidebarVisible
        ? `${this.maxWidth - 300}px`
        : `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: { company: this.company, isEdit, proposal },
    });
    ref.afterClosed().subscribe(() => {
      if (proposal?.id) this.loadProposal(String(proposal.id));
    });
  }

  private openProformaDialog(proposal: Proposal | null, isEdit: boolean): void {
    const ref = this.dialog.open(ProformaModalComponent, {
      maxWidth: this.isSidebarVisible
        ? `${this.maxWidth - 300}px`
        : `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: { company: this.company, isEdit, proposal },
    });
    ref.afterClosed().subscribe(() => {
      if (proposal?.id) this.loadProposal(String(proposal.id));
    });
  }

  downloadFile(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager
      .fetchProposalUrl(this.company?.id, proposal.id)
      .subscribe({
        next: (url) => {
          this.isLoading = false;
          this.openUrl(url.url);
        },
        error: (err) => {
          this.isLoading = false;
          this.alertMessage = err.message;
        },
      });
  }

  downloadSignedProposal(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager.fetchSignedProposalUrl(proposal.id).subscribe({
      next: (url) => {
        this.isLoading = false;
        this.openUrl(url.url);
      },
      error: (err) => {
        this.isLoading = false;
        this.alertMessage = err.message;
      },
    });
  }

  navigateToSignedProposal(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();
    this.dialog.open(SignedProposalModalComponent, {
      width: this.isSidebarVisible
        ? `${this.maxWidth - 300}px`
        : `${this.maxWidth}px`,
      height: `${this.maxHeight}px`,
      data: { proposal, company: this.company },
    });
  }

  openConfirmDialog(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete proposal ${proposal.proposalNumber}?`,
      },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (confirmed) this.deleteProposal(proposal);
    });
  }

  private deleteProposal(proposal: Proposal): void {
    this.isLoading = true;
    this.companyManager.removeProposal(proposal.id).subscribe({
      next: () => {
        this.isLoading = false;
        this.goBack();
      },
      error: (err) => {
        this.isLoading = false;
        this.alertMessage = err.message;
      },
    });
  }

  private openUrl(url: string): void {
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

  closeAlert(): void {
    this.alertMessage = null;
  }

  navigateToSendProposal(event: Event, proposal: Proposal): void {
    event.stopImmediatePropagation();

    let entity = proposal.company ? proposal.company : proposal.lead;

    const dialogConfig: any = {
      width: "600px",
      data: { proposal: proposal, company: entity },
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
            this.eventBus.emit({
              type: "UPDATE_PROPOSAL_COUNT",
            });
            this.loadProposal(String(proposal.id));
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
            this.loadProposal(String(proposal.id));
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

  loadSendLogs(proposalId: string): void {
    this.sendLogsLoading = true;
    this.companyManager.getProposalSendLog(proposalId).subscribe({
      next: (logs) => {
        this.sendLogs = logs;
        this.sendLogsLoading = false;
      },
      error: () => {
        // Non-critical: fail silently, panel just shows empty state
        this.sendLogs = [];
        this.sendLogsLoading = false;
      },
    });
  }

  onResendProposal(): void {
    if (!this.proposal) return;
    let entity = this.proposal.company
      ? this.proposal.company
      : this.proposal.lead;
    this.dialog
      .open(SendProposalModalComponent, {
        width: "600px",
        data: { proposal: this.proposal, company: entity },
      })
      .afterClosed()
      .subscribe((result) => {
        if (result && this.proposal?.id) {
          this.loadSendLogs(String(this.proposal.id));
        }
      });
  }

  onLogActivity(): void {
    if (!this.proposal) return;
    this.dialog
      .open(LogActivityModalComponent, {
        width: "500px",
        data: { proposalNumber: this.proposal.proposalNumber },
      })
      .afterClosed()
      .subscribe((result: LogActivityResult | null) => {
        if (!result || !this.proposal?.id) return;
        this.companyManager
          .logProposalActivity(this.proposal.id, result)
          .subscribe({
            next: () => {
              this.loadSendLogs(String(this.proposal!.id));
            },
            error: (err) => {
              this.alertMessage = err.message || "Failed to save activity";
            },
          });
      });
  }

  // Add method alongside onLogActivity()
  onSendFollowUp(): void {
    if (!this.proposal) return;
    this.dialog
      .open(FollowUpEmailModalComponent, {
        width: "500px",
        data: { proposalNumber: this.proposal.proposalNumber },
      })
      .afterClosed()
      .subscribe((result: FollowUpEmailResult | null) => {
        if (!result || !this.proposal?.id) return;
        this.isLoading = true;
        this.companyManager
          .sendProposalFollowUpEmail(this.proposal.id, result)
          .subscribe({
            next: () => {
              this.isLoading = false;
              this.alertMessage = "Follow-up email sent successfully";
              this.loadSendLogs(String(this.proposal!.id));
            },
            error: (err) => {
              this.isLoading = false;
              this.alertMessage =
                err.message || "Failed to send follow-up email";
            },
          });
      });
  }
}
