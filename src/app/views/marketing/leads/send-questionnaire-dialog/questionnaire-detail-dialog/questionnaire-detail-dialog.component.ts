// components/questionnaire-detail-dialog/questionnaire-detail-dialog.component.ts
import { Component, Inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatChipsModule } from "@angular/material/chips";
import {
  QuestionnaireInviteDetail,
  QuestionnaireQuestion,
} from "../../../../../model/questionnaire";
import { MatButtonModule } from "@angular/material/button";
import jsPDF from "jspdf";

@Component({
  selector: "app-questionnaire-detail-dialog",
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatIconModule,
    MatChipsModule,
    MatButtonModule,
  ],
  templateUrl: "./questionnaire-detail-dialog.component.html",
  styleUrl: "./questionnaire-detail-dialog.component.scss",
})
export class QuestionnaireDetailDialogComponent {
  exporting = false;
  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { detail: QuestionnaireInviteDetail },
    private dialogRef: MatDialogRef<QuestionnaireDetailDialogComponent>,
  ) {}

  formatAnswer(question: QuestionnaireQuestion, answer: any): string {
    if (answer === undefined || answer === null || answer === "")
      return "Not answered";

    if (question.type === "date") {
      return new Date(answer).toLocaleDateString("en-GB", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }

    if (Array.isArray(answer)) return answer.join(", ");

    return String(answer);
  }

  cancel() {
    this.dialogRef.close(false);
  }

  async exportToPdf(): Promise<void> {
    this.exporting = true;
    const pdf = new jsPDF();
    const headerUrl = "assets/logo.png";
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const leftMargin = 10;
    const bottomMargin = 20;

    try {
      const headerDataURL = await this.getImageAsDataURL(headerUrl);
      const headerHeight = 16;

      pdf.addImage(headerDataURL, "JPEG", 10, 10, 110, headerHeight);

      const companyInfo = [
        "Office No. 1802, Silver Tower",
        "Marasi Drive, Business Bay",
        "Dubai, United Arab Emirates",
        "P.O Box: 19389",
        "TRN 105397535300003",
        "info@alyaauditors.com",
      ];

      const textYPosition = 5 + headerHeight + 12;
      const lineSpacing = 4;
      companyInfo.forEach((line, index) => {
        pdf.setFontSize(8);
        pdf.setFont("helvetica", "normal");
        pdf.text(line, leftMargin, textYPosition + index * lineSpacing);
      });

      pdf.setTextColor(0, 0, 0);

      // Title
      const titleText = this.data.detail.title || "Questionnaire Response";
      pdf.setFontSize(12);
      pdf.setFont("helvetica", "bold");
      const titleWidth = pdf.getTextWidth(titleText);
      const titleX = (pdfWidth - titleWidth) / 2;
      let yPosition = textYPosition + companyInfo.length * lineSpacing + 10;
      pdf.text(titleText, titleX, yPosition);

      yPosition += 5;
      pdf.setLineWidth(0.5);
      pdf.line(10, yPosition, pdfWidth - 10, yPosition);
      yPosition += 10;

      // Meta info
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "bold");
      pdf.text("Status:", leftMargin, yPosition);
      pdf.setFont("helvetica", "italic");
      pdf.text(this.data.detail.status, 40, yPosition);
      yPosition += 5;

      if (this.data.detail.submittedAt) {
        pdf.setFont("helvetica", "bold");
        pdf.text("Submitted:", leftMargin, yPosition);
        pdf.setFont("helvetica", "italic");
        pdf.text(
          new Date(this.data.detail.submittedAt).toLocaleString(),
          40,
          yPosition,
        );
        yPosition += 5;
      }

      yPosition += 10;

      // Questions + answers
      const maxWidth = pdfWidth - leftMargin * 2;

      for (const q of this.data.detail.questions) {
        const answerValue = this.data.detail.answers
          ? this.data.detail.answers[q.id]
          : null;
        const answerText = this.formatAnswer(q, answerValue);

        const questionLines = pdf.splitTextToSize(q.label, maxWidth);
        const answerLines = pdf.splitTextToSize(answerText, maxWidth);
        const blockHeight = (questionLines.length + answerLines.length) * 5 + 8;

        // page break if this block won't fit
        if (yPosition + blockHeight > pageHeight - bottomMargin) {
          pdf.addPage();
          yPosition = 20;
        }

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);
        pdf.text(questionLines, leftMargin, yPosition);
        yPosition += questionLines.length * 5 + 2;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);
        pdf.setTextColor(60, 60, 60);
        pdf.text(answerLines, leftMargin, yPosition);
        pdf.setTextColor(0, 0, 0);
        yPosition += answerLines.length * 5 + 8;
      }

      const safeTitle = titleText.replace(/[^a-z0-9]/gi, "-").toLowerCase();
      pdf.save(`${safeTitle}-response.pdf`);
    } catch (error) {
      console.error("Failed to generate PDF", error);
    } finally {
      this.exporting = false;
    }
  }

  getImageAsDataURL(imageSource: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = imageSource;

      img.onload = () => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) {
          reject("Unable to get canvas context.");
          return;
        }
        canvas.width = img.width;
        canvas.height = img.height;
        context.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };

      img.onerror = (error) => reject("Error loading image: " + error);
    });
  }

  // add to component class
  get answeredCount(): number | null {
    if (!this.data.detail.answers) return 0;
    return this.data.detail.questions.filter(
      (q) => this.data.detail.answers?.[q.id],
    ).length;
  }
}
