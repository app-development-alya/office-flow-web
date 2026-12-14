import {
  ChangeDetectorRef,
  Component,
  OnInit,
  OnDestroy,
  inject,
} from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { Router } from "@angular/router";
import { Campaign } from "../../../model/campaign"; // Ensure this model has name, title, body, etc.
import { Pagination } from "../../../model/company-service"; // Adjust if needed
import { CampaignService } from "./campaign-service"; // Ensure this service exists and works
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button"; // Fixed: import module
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field"; // Added for safety
import { MatInputModule } from "@angular/material/input";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatTableModule } from "@angular/material/table";
import { MatTooltipModule } from "@angular/material/tooltip"; // Added for matTooltip
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { map, startWith } from "rxjs";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { MatDialog } from "@angular/material/dialog";

@Component({
  selector: "app-campaigns",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule, // Fixed
    MatIconModule,
    MatTooltipModule, // Added
    MatFormFieldModule, // Added
    MatInputModule,
    MatExpansionModule,
    MatProgressBarModule,
    MatPaginatorModule,
    NgbAlertModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
  ],
  templateUrl: "./campaigns.component.html",
  styleUrl: "./campaigns.component.scss",
})
export class CampaignsComponent implements OnInit, OnDestroy {
  campaignForm: FormGroup;
  displayedColumns: string[] = ["name", "title", "body", "actions"]; // Fixed: matches actual columns
  dataSource: Campaign[] = [];
  isLoading = false;
  alertMessage: string | null = null;
  dialog = inject(MatDialog);

  panelOpenState = false;
  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };

  pageIndex = 0;

  constructor(
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef,
    private campaignService: CampaignService,
    private fb: FormBuilder,
  ) {
    this.campaignForm = this.fb.group({
      name: ["", Validators.required],
      title: ["", Validators.required],
      body: ["", Validators.required],
    });
  }

  ngOnInit() {
    this.getCampaigns();
  }

  ngOnDestroy() {}

  getCampaigns() {
    this.isLoading = true;
    this.campaignService.getCampaigns(this.pagination).subscribe({
      next: (response) => {
        this.dataSource = response.data || [];
        this.pagination = response.pagination || this.pagination;
        this.isLoading = false;
        this.changeDetectorRef.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage = error.message || "Failed to load campaigns";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  addCampaign() {
    if (this.campaignForm.invalid) return;

    this.isLoading = true;
    this.alertMessage = null;

    const newCampaign = this.campaignForm.value;

    this.campaignService.addCampaign(newCampaign).subscribe({
      next: () => {
        this.campaignForm.reset();
        this.getCampaigns(); // Refresh list
        this.isLoading = false;
        this.alertMessage = "Campaign created successfully";
        this.changeDetectorRef.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage = error.message || "Failed to create campaign";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  onDelete(event: Event, campaign: Campaign) {
    event.stopPropagation();
    // Implement delete logic here (call service, then refresh)

    this.openConfirmDialog(campaign);
  }

  closeAlert() {
    this.alertMessage = null;
  }

  onPageChange(event: PageEvent) {
    this.pagination.pageSize = event.pageSize;
    this.pagination.currentPage = event.pageIndex + 1;
    this.pageIndex = event.pageIndex;
    this.getCampaigns();
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
  }

  onRowClicked(campaign: Campaign) {
    const url = `campaigns/${campaign.id}`;
    this.router.navigate([url], { state: { campaign: campaign } });
  }

  openConfirmDialog(campaign: Campaign): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete ${campaign.name}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.campaignService.deleteCampaign(campaign.id).subscribe({
          next: () => {
            this.getCampaigns(); // Refresh list
          },
          error: (error) => {
            this.alertMessage = error.message || "Failed to delete campaign";
            this.changeDetectorRef.detectChanges();
          },
        });
      }
    });
  }
}
