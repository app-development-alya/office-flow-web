import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, inject, Input } from "@angular/core";
import { FormBuilder, ReactiveFormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatDialog } from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { Router, ActivatedRoute } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Company } from "../../../../../app/model/company";
import { CompanyService } from "../../../../../app/model/company-service";
import { Employee } from "../../../../../app/model/employe";
import { Lead } from "../../../../../app/model/lead";
import { Service, Period, Phase } from "../../../../../app/model/service";
import { AuthService } from "../../../../../app/views/auth/auth.service";
import { ConfirmDialogComponent } from "../../../../../app/views/confirm-dialog/confirm-dialog.component";
import { EmployeeService } from "../../../../../app/views/employees/employee.service";
import { LeadManager } from "../leads.manager";
import { ChipInputModalComponent } from "../../../../../app/views/chip-input-modal/chip-input-modal.component";
import { QuestionnaireDetailDialogComponent } from "../send-questionnaire-dialog/questionnaire-detail-dialog/questionnaire-detail-dialog.component";
import { SendQuestionnaireDialogComponent } from "../send-questionnaire-dialog/send-questionnaire-dialog.component";
import { QuestionnaireInvite } from "../../../../model/questionnaire";
import {
  MatProgressSpinner,
  MatProgressSpinnerModule,
  MatSpinner,
} from "@angular/material/progress-spinner";
import { ManualResponseDialogComponent } from "../manual-response-dialog/manual-response-dialog.component";
import { LeadActivityLogModalComponent } from "./lead-activity-log-modal/lead-activity-log-modal.component";

@Component({
  selector: "app-lead-detail",
  standalone: true,
  imports: [
    CommonModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatExpansionModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCardModule,
    MatProgressBarModule,
    NgbAlertModule,
    ReactiveFormsModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatProgressSpinner,
  ],
  templateUrl: "./lead-detail.component.html",
  styleUrl: "./lead-detail.component.scss",
})
export class LeadDetailComponent {
  @Input() lead?: Lead;
  dialog = inject(MatDialog);

  dataSource: CompanyService[] = [];
  panelOpenState = false;
  addButtonTitle = "Add Service";

  services: Service[] = [];
  employees: Employee[] = [];
  period = Period;
  isLoading = false;

  alertMessage: string | null = null;
  alertType: string = "info";
  isError = false;

  role: string | null = null;
  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  isSidebarOpen: boolean = false;
  selectedPhase?: Phase;
  employeeId: string | null = "-1";
  isEmployee?: boolean;

  questionnaires: QuestionnaireInvite[] = [];
  loadingQuestionnaires = false;
  questionnaireColumns = ["title", "status", "sentAt", "actions"];
  loadingInviteId: string | null = null;
  isFromLeadDiscovery = false;

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private changeDetectorRefs: ChangeDetectorRef,
    private leadService: LeadManager,
    private employeeService: EmployeeService,
    private route: ActivatedRoute,
    private authService: AuthService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? null;
    this.isEmployee =
      this.authService.getUser()?.role?.toLowerCase() === "employee";

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
    this.isFromLeadDiscovery = history.state.isFromLeadDiscovery ?? false;
  }

  ngOnInit(): void {
    if (history.state.lead) {
      this.lead = history.state.lead;
      if (this.lead?.id) this.loadQuestionnaires(this.lead.id);
    }
    const leadId = this.route.snapshot.paramMap.get("id");
    if (leadId) {
      this.loadLead(leadId);
      this.loadQuestionnaires(leadId);
    }
  }

  loadLead(leadId: string) {
    this.leadService.getLead(leadId).subscribe({
      next: (company) => {
        this.lead = company;
        this.changeDetectorRefs.detectChanges();
      },
      error: (error) => {
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  closeAlert() {
    this.alertMessage = null;
    this.alertType = "info";
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "proadmin" ||
      this.role?.toLowerCase() === "accountingadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin" ||
      this.role?.toLowerCase() == "marketingadmin"
    );
  }

  navigate(url: string): void {
    this.router.navigateByUrl(url);
  }

  async openProposals() {
    const url = `companies/${this.lead?.id}/proposals`;
    this.router.navigate([url], {
      state: { company: this.lead, isFromLeads: true },
    });
  }

  openConfirmDialog(): void {
    const dialogRef = this.dialog.open(ChipInputModalComponent, {
      width: "350px",
      data: {
        title: "Select region and convert the lead to a client",
        message: `Are you sure you want to convert this lead to a client?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        let regionIds = result?.map((region: any) => region.id) ?? [];
        this.leadService.convertToClient(this.lead, regionIds).subscribe({
          next: (company) => {
            this.isLoading = false;
            this.confirmNavigateToClientsPage(company.company);
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong, please try again.";
          },
        });
      }
    });
  }

  confirmNavigateToClientsPage(company: Company): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Comfirm Navigation",
        message: `Lead has been successfully converted to a client. Do you want to navigate to the client page?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.navigateToClient(company);
      }
    });
  }

  navigateToClient(company: Company) {
    const url = `companies/${company.id}`;
    this.router.navigate([url], { state: { company: company } });
  }

  openRejectDialog(): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Rejection",
        message: `Are you sure you want to mark this leas as rejected?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.leadService.rejectLead(this.lead).subscribe({
          next: (company) => {
            this.isLoading = false;
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong, please try again.";
          },
        });
      }
    });
  }

  openActivityLog(): void {
    this.dialog.open(LeadActivityLogModalComponent, {
      width: "95vw",
      data: { lead: this.lead },
    });
  }

  async navigateToClientDetailPage() {
    const url = `companies/${this.lead?.companyId}`;
    this.router.navigate([url], {
      state: { company: this.lead, isFromLeads: true },
    });
  }

  getStatusText(isConverted: string | number): string {
    switch (+isConverted) {
      case 1:
        return "Converted";
      case 2:
        return "Rejected";
      default:
        return "Not Converted";
    }
  }

  loadQuestionnaires(leadId: string): void {
    this.loadingQuestionnaires = true;
    this.leadService.getQuestionnaires(leadId).subscribe({
      next: (data) => {
        this.questionnaires = data;
        this.loadingQuestionnaires = false;
      },
      error: () => {
        this.loadingQuestionnaires = false;
      },
    });
  }

  openSendQuestionnaireDialog(): void {
    const ref = this.dialog.open(SendQuestionnaireDialogComponent, {
      width: "95vw",
      maxHeight: "95vh",
      data: {
        leadId: this.lead?.id,
        leadName: this.lead?.name,
        leadEmail: this.lead?.email,
      },
    });

    ref.afterClosed().subscribe((result) => {
      if (result && this.lead?.id) this.loadQuestionnaires(this.lead.id);
    });
  }

  openQuestionnaireDetail(invite: QuestionnaireInvite): void {
    if (!this.lead?.id) return;
    this.loadingInviteId = invite.inviteId;
    this.leadService
      .getQuestionnaireDetail(this.lead.id, invite.inviteId)
      .subscribe({
        next: (detail) => {
          this.loadingInviteId = null;
          this.dialog.open(QuestionnaireDetailDialogComponent, {
            width: "95vw",
            maxHeight: "85vh",
            data: { detail },
          });
        },
        error: () => {
          this.loadingInviteId = null;
          this.alertType = "danger";
          this.alertMessage = "Failed to load questionnaire";
        },
      });
  }

  openManualEntryDialog(invite: QuestionnaireInvite): void {
    if (!this.lead?.id) return;
    this.leadService
      .getQuestionnaireDetail(this.lead.id, invite.inviteId)
      .subscribe({
        next: (detail) => {
          const ref = this.dialog.open(ManualResponseDialogComponent, {
            width: "95vw",
            maxHeight: "85vh",
            data: { leadId: this.lead!.id, detail },
          });
          ref.afterClosed().subscribe((result) => {
            if (result && this.lead?.id) this.loadQuestionnaires(this.lead.id);
          });
        },
      });
  }
}
