import { CommonModule } from "@angular/common";
import { Component, inject, Inject, Optional } from "@angular/core";
import { FormBuilder, ReactiveFormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatDividerModule } from "@angular/material/divider";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { timeAgo } from "src/app/common/date.format";
import { LeaveActivityLog, LogDetails } from "src/app/model/leave-log";
import { Employee } from "src/app/model/employe";
import { Status, Phase } from "src/app/model/service";
import { ServiceCommentsModalComponent } from "src/app/views/companies/company-service-detail/service-comments-modal/service-comments-modal.component";
import { LeaveService } from "../../leave-service";
import { Leave } from "src/app/model/leave";

@Component({
  selector: "app-leave-activity-log",
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogTitle,
    MatInputModule,
    ReactiveFormsModule,
    CommonModule,
    MatDividerModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  templateUrl: "./leave-activity-log.component.html",
  styleUrl: "./leave-activity-log.component.scss",
})
export class LeaveActivityLogComponent {
  readonly dialogRef = inject(MatDialogRef<ServiceCommentsModalComponent>);
  leave?: Leave;
  isLoading = false;
  alertMessage?: string | null = null;
  currentUserId?: string | null = null;
  logs: LeaveActivityLog[] = [];

  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private leaveService: LeaveService
  ) {
    this.leave = data.leave;

    this.getActivityLog();
  }

  onCancel() {
    this.dialogRef.close();
  }

  closeDialog() {
    this.dialogRef.close();
  }

  getActivityLog() {
    this.isLoading = true;

    this.leaveService.getLeaveActivityLog(this.leave?.id).subscribe({
      next: (logs) => {
        this.logs = logs;
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  isCreateAction(details: LogDetails): details is { action: "create" } {
    return (details as any).action === "create";
  }

  isModifyAction(details: LogDetails): details is { action: "modify" } {
    return (details as any).action === "modify";
  }

  isDeleteAction(details: LogDetails): details is { action: "delete" } {
    return (details as any).action === "delete";
  }

  isGenericChange(details: LogDetails): details is {
    field: string;
    oldValue: string | null;
    newValue: string | null;
  } {
    return (
      !this.isCreateAction(details) &&
      !this.isModifyAction(details) &&
      !this.isDateChange(details) &&
      !this.isDeleteAction(details)
    );
  }

  isDateChange(details: LogDetails): details is {
    field: string;
    oldValue: string | null;
    newValue: string | null;
  } {
    const dateFields = [
      "fromDate",
      "toDate",
      "startDate",
      "endDate",
      "officialDeadLine",
    ];
    return dateFields.includes((details as any).field);
  }

  getLogMessage(log: LeaveActivityLog): string {
    let message = log.message ?? "";
    let logDetail;
    if (log.details && log.details?.length > 0) {
      logDetail = log.details[0];
    }

    if (logDetail?.field === "startDate" || logDetail?.field === "endDate") {
      message = `${logDetail.fieldName} changed from ${formatDateTime(
        logDetail.oldValue
      )} to ${formatDateTime(logDetail.newValue)}`;
    }

    return message;
  }
}

export function formatDateTime(date?: string | null): string {
  return new Date(date ?? "").toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
