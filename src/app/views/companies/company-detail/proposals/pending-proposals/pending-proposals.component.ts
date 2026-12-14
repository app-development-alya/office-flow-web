import { ChangeDetectorRef, Component, inject } from "@angular/core";
import { FormBuilder, ReactiveFormsModule } from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import { Router } from "@angular/router";
import { CommonModule } from "@angular/common";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatTableModule } from "@angular/material/table";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { EventBusService } from "../../../../../common/event-bus-service";
import { AuthService } from "../../../../auth/auth.service";
import { RegionService } from "../../../../regions/region.service";
import { ProposalService } from "../proposal.service";
import { PendingProposal } from "../../../../../model/pending-proposal";
import { GenerateProposalComponent } from "../generate-proposal/generate-proposal.component";
import { MatButton, MatIconButton } from "@angular/material/button";

@Component({
  selector: "app-pending-proposals",
  standalone: true,
  imports: [
    MatTableModule,
    MatIcon,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    CommonModule,
    NgbAlertModule,
    MatProgressBarModule,
    ReactiveFormsModule,
    MatIconModule,
    MatButton,
    MatIconButton,
  ],
  templateUrl: "./pending-proposals.component.html",
  styleUrl: "./pending-proposals.component.scss",
})
export class PendingProposalsComponent {
  dialog = inject(MatDialog);
  displayedColumns: string[] = [
    "name",
    "lastPeriod",
    "lastProposalDate",
    "lastProposalNumber",
    "actions",
  ];
  dataSource: PendingProposal[] = [];
  isLoading = false;
  alertMessage: string | null = null;

  role: string | null = null;

  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  isSidebarOpen: boolean = false;
  constructor(
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef,
    private proposalService: ProposalService,
    private fb: FormBuilder,
    private regionService: RegionService,
    private authService: AuthService,
    private eventBus: EventBusService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
  }

  ngOnInit() {
    this.loadPendingProposal();
  }

  ngOnDestroy() {}

  loadPendingProposal() {
    this.isLoading = true;
    this.proposalService.getPendingProposals().subscribe({
      next: (companies) => {
        this.isLoading = false;
        this.dataSource = companies.data || [];

        this.changeDetectorRef.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  onRowClicked(pendingProposal: PendingProposal) {
    const url = `companies/${pendingProposal.id}/proposals`;
    this.router.navigate([url], {
      state: { company: pendingProposal, isFromPendingProposals: true },
    });
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "proadmin" ||
      this.role?.toLowerCase() === "accountingadmin"
    );
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() == "superadmin";
  }

  onAddProposal(event: Event, pendingProposal: PendingProposal) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: {
        company: pendingProposal,
        isEdit: false,
        isFromLeads: false,
      },
    };

    const dialogRef = this.dialog.open(GenerateProposalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      this.loadPendingProposal();
    });
  }
}

export interface CompanyExportData {
  name: string;
  address: string;
  email: string;
  phone: string;
  kyc?: string;
}
