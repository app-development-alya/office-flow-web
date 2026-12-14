import { Component, inject, Inject, Optional } from "@angular/core";
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogTitle,
} from "@angular/material/dialog";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatDividerModule } from "@angular/material/divider";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import jsPDF from "jspdf";
import { timeAgo } from "../../../../../common/date.format";
import { Lead } from "../../../../../model/lead";
import { LeadActivityLog, LogDetails } from "../../../../../model/lead-log";
import { LeadManager } from "../../leads.manager";

@Component({
  selector: "app-lead-activity-log-modal",
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogTitle,
    CommonModule,
    MatDividerModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  templateUrl: "./lead-activity-log-modal.component.html",
  styleUrl: "./lead-activity-log-modal.component.scss",
})
export class LeadActivityLogModalComponent {
  readonly dialogRef = inject(MatDialogRef<LeadActivityLogModalComponent>);
  lead?: Lead;
  isLoading = false;
  alertMessage?: string | null = null;
  logs: LeadActivityLog[] = [];

  constructor(
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private leadManager: LeadManager,
  ) {
    this.lead = data.lead;
    this.getActivityLog();
  }

  closeDialog() {
    this.dialogRef.close();
  }

  getActivityLog() {
    this.isLoading = true;
    this.leadManager.getLeadActivityLog(this.lead?.id).subscribe({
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

  isDeleteAction(details: LogDetails): details is { action: "delete" } {
    return (details as any).action === "delete";
  }

  isConvertAction(details: LogDetails): details is { action: "convert" } {
    return (details as any).action === "convert";
  }

  isRejectAction(details: LogDetails): details is { action: "reject" } {
    return (details as any).action === "reject";
  }

  isSendQuestionnaireAction(
    details: LogDetails,
  ): details is { action: "send_questionnaire"; inviteId: string } {
    return (details as any).action === "send_questionnaire";
  }

  isQuestionnaireResponseAction(
    details: LogDetails,
  ): details is { action: "questionnaire_response"; inviteId: string } {
    return (details as any).action === "questionnaire_response";
  }

  isGenericChange(details: LogDetails): details is {
    field: string;
    oldValue: string | null;
    newValue: string | null;
  } {
    return (
      !this.isCreateAction(details) &&
      !this.isDeleteAction(details) &&
      !this.isConvertAction(details) &&
      !this.isRejectAction(details) &&
      !this.isSendQuestionnaireAction(details) &&
      !this.isQuestionnaireResponseAction(details)
    );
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
        resolve(canvas.toDataURL("image/jpeg", 0.9));
      };

      img.onerror = (err) => reject(err);
    });
  }

  private formatLogDetails(log: LeadActivityLog): any {
    const d = log.details;
    if (!d) return "";
    if ("action" in d) return null;

    const change = d as { field: string; oldValue?: any; newValue?: any };
    const oldVal = change.oldValue ?? null;
    const newVal = change.newValue ?? "N/A";

    if (!oldVal) {
      return `Set to: ${newVal}`;
    }
    return `From: ${oldVal} - To: ${newVal}`;
  }

  async downloadAsPDF() {
    if (this.logs.length === 0) {
      this.alertMessage = "No activity logs to export";
      return;
    }

    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const logoUrl = "assets/logo.png";

    try {
      const logoDataURL = await this.getImageAsDataURL(logoUrl);
      let y = 10;

      pdf.addImage(logoDataURL, "JPEG", 10, y, 110, 16);
      y += 25;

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

      pdf.setFontSize(16);
      pdf.setFont("helvetica", "bold");
      pdf.text("Lead Activity Log Report", pageWidth / 2, y, {
        align: "center",
      });
      y += 15;

      pdf.setFontSize(11);
      pdf.setFont("helvetica", "normal");
      pdf.text(`Lead: ${this.lead?.name ?? "N/A"}`, 10, y);
      y += 10;

      pdf.setFontSize(10);
      for (const log of this.logs) {
        pdf.setFont("helvetica", "bold");
        const messageLines = pdf.splitTextToSize(
          log.message ?? "",
          pageWidth - 20,
        );
        pdf.text(messageLines, 10, y);
        y += messageLines.length * 4 + 2;

        if (log.details) {
          const detailText = this.formatLogDetails(log);
          if (detailText?.trim()) {
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9.5);
            const detailLines = pdf.splitTextToSize(detailText, pageWidth - 38);
            pdf.text(detailLines, 15, y);
            y += detailLines.length * 4 + 2;
          }
        }

        pdf.setFont("helvetica", "italic");
        pdf.setFontSize(9);
        pdf.setTextColor(100, 100, 100);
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

        pdf.setTextColor(0, 0, 0);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);

        y += 4;
        pdf.setLineWidth(0.3);
        pdf.line(10, y, pageWidth - 10, y);
        y += 8;

        if (y > 270) {
          pdf.addPage();
          y = 20;
        }
      }

      const fileName = `Activity-Log-${this.lead?.name?.replace(/[^a-zA-Z0-9]/g, "-") ?? "Lead"}.pdf`;
      pdf.save(fileName);
    } catch (err) {
      console.error("PDF generation failed:", err);
      this.alertMessage = "Failed to generate PDF. Check console for details.";
    }
  }
}
