import { CommonModule } from "@angular/common";
import { Component, inject, Inject, Optional } from "@angular/core";
import { FormBuilder, FormGroup, ReactiveFormsModule } from "@angular/forms";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import {
  MatDialogActions,
  MatDialogTitle,
  MatDialogContent,
  MAT_DIALOG_DATA,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { Leave, LeaveSummary } from "../../../../model/leave";
import { CompanyModalComponent } from "../../../companies/company-modal/company-modal.component";
import { RegionService } from "../../../regions/region.service";
import { LeaveService } from "../../leave-service";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { LeaveFilterRequest } from "../../../../model/leave-filter-request";
import { MatTableModule } from "@angular/material/table";

@Component({
  selector: "app-leave-request-modal",
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogActions,
    MatDialogTitle,
    MatDialogContent,
    MatInputModule,
    ReactiveFormsModule,
    CommonModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatProgressBarModule,
    MatTableModule,
  ],
  templateUrl: "./leave-request-modal.component.html",
  styleUrl: "./leave-request-modal.component.scss",
})
export class LeaveRequestModalComponent {
  readonly dialogRef = inject(MatDialogRef<CompanyModalComponent>);
  leave: Leave;

  isLoading = false;
  alertMessage: string | null = null;
  leaveSummary: LeaveSummary[] = [];
  filter: LeaveFilterRequest;
  currentFilter: LeaveFilterRequest;
  displayedColumns: string[] = ["leaveType", "total", "remaining", "taken"];
  isDownloading = false;
  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: Leave,
    private regionService: RegionService,
    private leaveService: LeaveService,
  ) {
    this.leave = data;
    this.filter = {
      employees: [],
    };

    this.currentFilter = this.filter;
    this.currentFilter.employees = [];
    this.currentFilter.employeeId = this.leave.employeeId;

    this.getLeaveSummaryOfEmployee();
  }

  getLeaveSummaryOfEmployee() {
    this.isLoading = true;
    this.leaveService.getLeaveSummaryOfEmployee(this.currentFilter).subscribe({
      next: (leaves) => {
        this.leaveSummary = leaves.data || [];

        this.isLoading = false;
      },
      error: (error) => {
        this.leaveSummary = [];
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again later";
      },
    });
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {}

  formatDays(days: string | number | undefined): string {
    if (days === undefined || days === null || isNaN(Number(days))) {
      return "0"; // or any default value you prefer
    }

    const num = parseFloat(days.toString());
    return num % 1 === 0 ? num.toFixed(0) : num.toFixed(1);
  }

  onApprove() {
    this.isLoading = true;
    this.leaveService.updateLeaveStatus(this.leave.id, 1).subscribe({
      next: () => {
        this.isLoading = false;
        this.dialogRef.close(true);
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again later";
      },
    });
  }

  onReject() {
    this.isLoading = true;
    this.leaveService.updateLeaveStatus(this.leave.id, 2).subscribe({
      next: () => {
        this.isLoading = false;
        this.dialogRef.close(false);
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again later";
      },
    });
  }

  onDownloadDocument() {
    if (this.leave?.id) {
      this.isDownloading = true;
      this.leaveService.fetchDocumentUrl(this.leave.id).subscribe({
        next: (url) => {
          this.isLoading = false;
          this.downloadFileFromURL(url.url);
          this.isDownloading = false;
        },
        error: (error) => {
          this.isDownloading = false;
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong, please try again later";
        },
      });
    }
  }

  downloadFileFromURL(url: string) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.click();
  }
}
