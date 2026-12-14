import { Component, inject, Inject, Optional } from "@angular/core";
import {
  FormGroup,
  FormBuilder,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogTitle,
  MatDialogContent,
} from "@angular/material/dialog";
import { timeAgo } from "../../../../../app/common/date.format";
import { CompanyService } from "../../../../../app/model/company-service";
import { ServiceComment } from "../../../../../app/model/service-comment";
import { toUser } from "../../../../../app/model/user";
import { AuthService } from "../../../../../app/views/auth/auth.service";
import { CompanyManager } from "../../company.manager";
import { ServiceCommentsModalComponent } from "../service-comments-modal/service-comments-modal.component";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatDividerModule } from "@angular/material/divider";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import {
  CompanyServiceActivityLog,
  LogDetails,
} from "../../../../model/company-service-log";
import { Employee } from "../../../../model/employe";
import { Status, Phase } from "../../../../model/service";

import { MatProgressBarModule } from "@angular/material/progress-bar";
import jsPDF from "jspdf";

@Component({
  selector: "app-service-activity-log-modal",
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
  templateUrl: "./service-activity-log-modal.component.html",
  styleUrl: "./service-activity-log-modal.component.scss",
})
export class ServiceActivityLogModalComponent {
  readonly dialogRef = inject(MatDialogRef<ServiceCommentsModalComponent>);
  companyService?: CompanyService;
  isLoading = false;
  alertMessage?: string | null = null;
  currentUserId?: string | null = null;
  logs: CompanyServiceActivityLog[] = [];

  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private companyManager: CompanyManager,
    private authService: AuthService,
  ) {
    this.companyService = data.companyService;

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
    this.companyManager
      .getCompanyServiceActivityLog(this.companyService?.id)
      .subscribe({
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

  isGenerateAction(details: LogDetails): details is { action: "generate" } {
    return (details as any).action === "generate";
  }

  isUploadAction(details: LogDetails): details is { action: "upload" } {
    return (details as any).action === "upload";
  }

  isModifyAction(details: LogDetails): details is { action: "modify" } {
    return (details as any).action === "modify";
  }

  isDeleteAction(details: LogDetails): details is { action: "delete" } {
    return (details as any).action === "delete";
  }

  isStatusChange(details: LogDetails): details is {
    field: "status";
    oldValue: Status | null;
    newValue: Status | null;
  } {
    return (details as any).field === "status";
  }

  isAssigneeChange(details: LogDetails): details is {
    field: "assignee";
    oldValue: Employee | null;
    newValue: Employee;
  } {
    return (details as any).field === "assignee";
  }

  isReviewerChange(details: LogDetails): details is {
    field: "reviewer";
    oldValue: Employee | null;
    newValue: Employee;
  } {
    return (details as any).field === "reviewer";
  }

  isPhaseChange(
    details: LogDetails,
  ): details is { field: "phase"; oldValue: Phase | null; newValue: Phase } {
    return (details as any).field === "phase";
  }

  isGenericChange(details: LogDetails): details is {
    field: string;
    oldValue: string | null;
    newValue: string | null;
  } {
    return (
      !this.isCreateAction(details) &&
      !this.isGenerateAction(details) &&
      !this.isModifyAction(details) &&
      !this.isStatusChange(details) &&
      !this.isAssigneeChange(details) &&
      !this.isPhaseChange(details) &&
      !this.isDateChange(details) &&
      !this.isDeleteAction(details) &&
      !this.isUploadAction(details) &&
      !this.isReviewerChange(details)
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

  private getImageAsDataURL(imageSource: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.src = imageSource;

      img.onload = () => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) {
          reject("Canvas context error");
          return;
        }
        canvas.width = img.width;
        canvas.height = img.height;
        context.drawImage(img, 0, 0);
        const dataURL = canvas.toDataURL("image/jpeg", 0.9);
        resolve(dataURL);
      };

      img.onerror = (err) => reject(err);
    });
  }

  private formatLogDetails(log: CompanyServiceActivityLog): any {
    const d = log.details;
    if (!d) return "";

    if ("action" in d) return null;

    const change = d as { field: string; oldValue?: any; newValue?: any };

    if (this.isDateChange(d)) {
      const oldDate = change.oldValue
        ? new Date(change.oldValue).toLocaleDateString("en-GB")
        : null;
      const newDate = change.newValue
        ? new Date(change.newValue).toLocaleDateString("en-GB")
        : "N/A";

      if (oldDate) {
        return `From: ${oldDate} - To: ${newDate}`;
      } else {
        return `Set to: ${newDate}`;
      }
    }

    if (
      this.isAssigneeChange(d) ||
      this.isPhaseChange(d) ||
      this.isStatusChange(d) ||
      this.isReviewerChange(d)
    ) {
      return null;
    }

    if (change.field === "remarks") {
      return `Old Remarks:\n${change.oldValue ?? "Empty"}\n\nNew Remarks:\n${change.newValue ?? "Empty"}`;
    }

    const oldVal = change.oldValue ?? null;
    const newVal = change.newValue ?? "N/A";

    if (!oldVal) {
      return `Set to: ${newVal}`;
    } else {
      return `From: ${oldVal} - To: ${newVal}`;
    }
  }

  async downloadAsPDF() {
    if (this.logs.length === 0) {
      this.alertMessage = "No activity logs to export";
      return;
    }

    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const logoUrl = "assets/logo.png"; // adjust if path differs

    try {
      const logoDataURL = await this.getImageAsDataURL(logoUrl);

      let y = 10;

      // Logo
      pdf.addImage(logoDataURL, "JPEG", 10, y, 110, 16);
      y += 25;

      // Company address (same as your time-log PDF)
      const companyInfo = [
        "Office No. 1802, Silver Tower",
        "Marasi Drive, Business Bay",
        "Dubai, United Arab Emirates",
        "P.O Box: 19389",
        "TRN 105397535300003",
        "info@alyaauditors.com",
      ];
      pdf.setFontSize(8);
      companyInfo.forEach((line, i) => pdf.text(line, 10, y + i * 4));
      y += companyInfo.length * 4 + 10;

      // Title
      pdf.setFontSize(16);
      pdf.setFont("helvetica", "bold");
      pdf.text("Activity Log Report", pageWidth / 2, y, { align: "center" });
      y += 15;

      // Client & Service
      pdf.setFontSize(11);
      pdf.setFont("helvetica", "normal");
      pdf.text(`Client: ${this.companyService?.company?.name ?? "N/A"}`, 10, y);
      y += 7;
      pdf.text(
        `Service: ${this.companyService?.serviceNumber ?? ""} - ${this.companyService?.service?.name ?? "N/A"}`,
        10,
        y,
      );
      y += 10;

      // Activity entries
      pdf.setFontSize(10);
      for (const log of this.logs) {
        // 1. Bold Message
        pdf.setFont("helvetica", "bold");
        const messageLines = pdf.splitTextToSize(
          log.message ?? "",
          pageWidth - 20,
        );
        pdf.text(messageLines, 10, y);
        y += messageLines.length * 4 + 2;

        // 2. Details (indented like your HTML)
        if (log.details) {
          const detailText = this.formatLogDetails(log);
          if (detailText?.trim() != null && detailText?.trim() != "") {
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9.5);
            const detailLines = pdf.splitTextToSize(detailText, pageWidth - 38);
            pdf.text(detailLines, 15, y);
            y += detailLines.length * 4 + 2;
          }
        }

        // 3. User Name • Full DateTime  ← LAST ITEM (italic + lighter grey)
        pdf.setFont("helvetica", "italic");
        pdf.setFontSize(9);
        pdf.setTextColor(100, 100, 100); // light grey
        const userName =
          `${log.user?.firstName ?? ""} ${log.user?.lastName ?? ""}`.trim();
        const fullDateTime = new Date(log.timestamp!).toLocaleString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
        pdf.text(`${userName} • ${fullDateTime}`, 10, y);

        // Reset font & color
        pdf.setTextColor(0, 0, 0);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);

        // ==================== NEW: Horizontal line after each section ====================
        y += 4;
        pdf.setLineWidth(0.3);
        pdf.line(10, y, pageWidth - 10, y);

        // Final small spacing (exactly as you had - unchanged)
        y += 8;

        // Page break
        if (y > 270) {
          pdf.addPage();
          y = 20;
        }
      }

      // Save file
      const fileName = `Activity-Log-${this.companyService?.company?.name?.replace(/[^a-zA-Z0-9]/g, "-") ?? "Client"}-${
        this.companyService?.service?.name?.replace(/[^a-zA-Z0-9]/g, "-") ??
        "Service"
      }.pdf`;
      pdf.save(fileName);
    } catch (err) {
      console.error("PDF generation failed:", err);
      this.alertMessage = "Failed to generate PDF. Check console for details.";
    }
  }
}
