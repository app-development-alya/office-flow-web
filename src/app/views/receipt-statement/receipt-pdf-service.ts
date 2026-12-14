import { Injectable } from "@angular/core";
import jsPDF from "jspdf";
import { callAddFont } from "../../common/fonts/arabic";
import { addArabicBoldFont } from "../../common/fonts/arabic-bold";
import { formatWithOutPaddingZeros } from "../../common/number.format";
import { convertNumberToWords } from "../invoice/invoice.component";
import { formatDate } from "../company-services/list-services/list-services.component";

export interface ReceiptPdfData {
  receiptNumber: number | string;
  date: Date;
  amount: number | string;
  paymentMethod: string;
  companyName: string;
  being?: string | null;
  bank?: string | null;
  chequeNumber?: string | null;
  chequeDate?: Date | null;
  employeeFirstName?: string | null;
  employeeEmail?: string | null;
}

let fontsRegistered = false;

/**
 * Same layout as ReceiptComponent.generateReceipt, but driven by parameters
 * instead of component state, so it can be called in a loop.
 */
@Injectable({ providedIn: "root" })
export class ReceiptPdfService {
  async generate(data: ReceiptPdfData): Promise<jsPDF> {
    // Register the Arabic fonts once, before any document is created
    if (!fontsRegistered) {
      jsPDF.API.events.push(["addFonts", callAddFont]);
      jsPDF.API.events.push(["addFonts", addArabicBoldFont]);
      fontsRegistered = true;
    }

    const isCheque = data.paymentMethod?.toLowerCase() === "cheque";

    const pdf = new jsPDF();
    pdf.internal.pageSize.height = isCheque ? 155 : 145;

    const headerDataURL = await this.getImageAsDataURL("assets/logo.png");

    // A missing signature image should not block the receipt
    let signatureDataURL: string | null = null;
    const email = data.employeeEmail?.trim();
    var hasSignature = true;
    if (email) {
      try {
        signatureDataURL = await this.getImagePNGAsDataURL(
          `assets/signs/${email}.png`,
        );
      } catch {
        hasSignature = false;
        signatureDataURL = await this.getImagePNGAsDataURL(
          `assets/signs/sneha@alyaauditors.com.png`,
        );
      }
    }

    const pdfWidth = pdf.internal.pageSize.getWidth();

    const imgWidth = 110;
    const imgHeight = 16;
    pdf.addImage(headerDataURL, "JPEG", 5, 5, imgWidth, imgHeight);

    const rightX = pdfWidth - 10;
    pdf.setFontSize(10);
    pdf.text("Tel: (04) 876 9377", rightX, 8, { align: "right" });
    pdf.text("Mob: +971 52 9750690", rightX, 13, { align: "right" });
    pdf.text("P.O. Box 19389, Dubai, UAE", rightX, 18, { align: "right" });
    pdf.text("info@alyaauditors.com", rightX, 23, { align: "right" });

    const centerX = pdfWidth / 2;

    pdf.setDrawColor(0);
    pdf.setLineWidth(0.3);
    pdf.line(5, 35, rightX + 5, 35);

    pdf.setFont("Amiri-Bold");
    pdf.setFontSize(12);
    pdf.text("سند قبض", centerX, 40, { align: "center" });

    pdf.setFontSize(12);
    pdf.text("RECEIPT VOUCHER", centerX, 46, { align: "center" });

    const boxX = 10;
    const boxY = 55;
    const boxWidth = 40;
    const boxHeight = 10;
    const filsBoxWidth = 15;
    const dirhamsBoxWidth = boxWidth - filsBoxWidth;

    pdf.rect(boxX, boxY, dirhamsBoxWidth, boxHeight);
    pdf.rect(boxX + dirhamsBoxWidth, boxY, filsBoxWidth, boxHeight);

    pdf.setFontSize(10);
    pdf.text("Dhs.", boxX, boxY - 2);
    pdf.text("درهم", boxX + dirhamsBoxWidth - 2, boxY - 2, { align: "right" });
    pdf.text("Fils", boxX + dirhamsBoxWidth, boxY - 2);
    pdf.text("فلس", boxX + boxWidth, boxY - 2, { align: "right" });

    const { integerPart, decimalPart } = this.splitDecimalParts(data.amount);
    pdf.setFont("Amiri-Bold");
    pdf.setFontSize(14);
    pdf.text(
      `${formatWithOutPaddingZeros(integerPart)}`,
      boxX + dirhamsBoxWidth / 2,
      boxY + boxHeight / 2 + 2,
      { align: "center" },
    );

    pdf.setFontSize(12);
    pdf.text(
      `${decimalPart}`,
      boxX + dirhamsBoxWidth + filsBoxWidth / 2,
      boxY + boxHeight / 2 + 2,
      { align: "center" },
    );

    pdf.setFontSize(10);
    pdf.text("No.", rightX - 15, 55, { align: "right" });

    pdf.setFont("Amiri-Bold");
    pdf.setTextColor(255, 0, 0);
    pdf.setFontSize(14);
    pdf.text(`${data.receiptNumber}`, rightX, 55, { align: "right" });
    pdf.setTextColor(0, 0, 0);

    pdf.setFont("Amiri-Regular");
    pdf.setFontSize(10);
    pdf.text("تاريخ", rightX, 65, { align: "right" });

    const dateText = `${formatDate(data.date)}`;
    const dateTextWidth = pdf.getTextWidth(dateText);
    const dateTextX = rightX - dateTextWidth;

    pdf.setFont("Amiri-Bold");
    pdf.text(dateText, dateTextX, 65, { align: "right" });

    pdf.setFont("Amiri-Regular");
    pdf.text("Date:", dateTextX - 20, 65, { align: "right" });

    pdf.setLineDashPattern([1, 1], 0);
    pdf.line(dateTextX - (dateTextWidth + 1), 66, dateTextX + 2, 66);
    pdf.setLineDashPattern([], 0);

    let nextYPosition = 75;
    const receivedX = 10;

    const textWidthWithPadding = (text: string): number =>
      pdf.getTextWidth(text) + 2;

    const receivedValue = `${data.companyName}`;
    const sumValue = `${convertNumberToWords(Number(data.amount), false)}`;

    let paymentMethodValue = `${data.paymentMethod}`;
    if (isCheque) {
      paymentMethodValue = `Cheque No: ${data.chequeNumber ?? ""}`;
    }

    const dateValue = `${formatDate(data.chequeDate ?? data.date)}`;
    const bankNameValue = `${data.bank ?? ""}`;
    const beingValue = `${data.being ?? ""}`;

    const englishReceived = "Received from Mr./M/s.";
    const arabicReceived = "استلمنا من السيد/الساده";

    pdf.text(englishReceived, receivedX, nextYPosition);
    this.drawDottedLine(
      pdf,
      receivedX + textWidthWithPadding(englishReceived),
      rightX - 30,
      nextYPosition,
    );

    pdf.setFont("Amiri-Bold");
    pdf.text(
      receivedValue,
      receivedX + textWidthWithPadding(englishReceived),
      nextYPosition - 1,
    );

    pdf.setFont("Amiri-Regular");
    pdf.text(arabicReceived, rightX, nextYPosition, { align: "right" });
    nextYPosition += 10;

    const englishSum = "Sum of Dhs.";
    const arabicSum = "مجموع درهم";
    pdf.text(englishSum, receivedX, nextYPosition);
    this.drawDottedLine(
      pdf,
      receivedX + textWidthWithPadding(englishSum),
      rightX - 18,
      nextYPosition,
    );

    pdf.setFont("Amiri-Bold");
    pdf.text(
      sumValue,
      receivedX + textWidthWithPadding(englishSum),
      nextYPosition - 1,
    );

    pdf.setFont("Amiri-Regular");
    pdf.text(arabicSum, rightX, nextYPosition, { align: "right" });
    nextYPosition += 10;

    const englishByCash = "Payment method";
    const arabicByCash = "طريقة الدفع";
    pdf.text(englishByCash, receivedX, nextYPosition);
    this.drawDottedLine(
      pdf,
      receivedX + textWidthWithPadding(englishByCash),
      rightX - 18,
      nextYPosition,
    );
    pdf.setFont("Amiri-Bold");
    pdf.text(
      paymentMethodValue,
      receivedX + textWidthWithPadding(englishByCash),
      nextYPosition - 1,
    );

    pdf.setFont("Amiri-Regular");
    pdf.text(arabicByCash, rightX, nextYPosition, { align: "right" });
    nextYPosition += 10;

    if (isCheque) {
      const englishDated = "Dated";
      const arabicDated = "بتاريخ";
      pdf.text(englishDated, receivedX, nextYPosition);
      this.drawDottedLine(
        pdf,
        receivedX + textWidthWithPadding(englishDated),
        receivedX +
          textWidthWithPadding(englishDated) +
          pdf.getTextWidth(dateValue) +
          6,
        nextYPosition,
      );
      pdf.setFont("Amiri-Bold");
      pdf.text(
        dateValue,
        receivedX + textWidthWithPadding(englishDated),
        nextYPosition - 1,
      );

      pdf.setFont("Amiri-Regular");
      pdf.text(
        arabicDated,
        receivedX +
          textWidthWithPadding(englishDated) +
          pdf.getTextWidth(dateValue) +
          10 +
          5,
        nextYPosition,
        { align: "right" },
      );

      const englishBank = "Bank";
      const arabicBank = "البنك";
      const bankX =
        receivedX +
        textWidthWithPadding(englishDated) +
        pdf.getTextWidth(dateValue) +
        17;

      pdf.text(englishBank, bankX, nextYPosition);
      this.drawDottedLine(
        pdf,
        bankX + textWidthWithPadding(englishBank),
        rightX - 8,
        nextYPosition,
      );
      pdf.setFont("Amiri-Bold");
      pdf.text(
        bankNameValue,
        bankX + textWidthWithPadding(englishBank),
        nextYPosition - 1,
      );
      pdf.setFont("Amiri-Regular");
      pdf.text(arabicBank, rightX, nextYPosition, { align: "right" });
      nextYPosition += 10;
    }

    const englishBeing = "Being";
    const arabicBeing = "وذلك عن";

    pdf.text(englishBeing, receivedX, nextYPosition);
    this.drawDottedLine(
      pdf,
      receivedX + textWidthWithPadding(englishBeing),
      rightX - 12,
      nextYPosition,
    );
    pdf.setFont("Amiri-Bold");
    pdf.text(
      beingValue,
      receivedX + textWidthWithPadding(englishBeing),
      nextYPosition - 1,
    );

    pdf.setFont("Amiri-Regular");
    pdf.text(arabicBeing, rightX, nextYPosition, { align: "right" });

    nextYPosition += 20;

    const accountantName = hasSignature
      ? `${data.employeeFirstName ?? ""}`
      : "Sneha";

    const englishAccountant = "Accountant";
    const arabicAccountant = "محاسب";

    pdf.text(englishAccountant, receivedX, nextYPosition);
    this.drawDottedLine(
      pdf,
      receivedX + textWidthWithPadding(englishAccountant),
      receivedX + textWidthWithPadding(englishAccountant) + 60,
      nextYPosition,
    );

    pdf.text(arabicAccountant, rightX / 2, nextYPosition, { align: "right" });

    pdf.setFont("Amiri-Bold");
    pdf.text(
      accountantName,
      receivedX + textWidthWithPadding(englishAccountant),
      nextYPosition - 1,
    );
    pdf.setFont("Amiri-Regular");
    const englishSignature = "Receiver's Signature";
    const arabicSignature = "توقيع المستلم";
    const signatureX = rightX - pdf.getTextWidth(englishSignature) - 50;
    pdf.text(englishSignature, signatureX, nextYPosition);
    this.drawDottedLine(
      pdf,
      signatureX + textWidthWithPadding(englishSignature),
      rightX - 20,
      nextYPosition,
    );

    pdf.text(arabicSignature, rightX, nextYPosition, { align: "right" });

    if (signatureDataURL) {
      const signatureWidth = 15;
      const signatureHeight = 15;
      pdf.addImage(
        signatureDataURL,
        "JPEG",
        signatureX + textWidthWithPadding(englishSignature),
        nextYPosition - 15,
        signatureWidth,
        signatureHeight,
      );
    }

    pdf.setFillColor(95, 143, 86);
    const boxMargin = 5;
    const footerBoxX = boxMargin;
    const footerBoxWidth = pdf.internal.pageSize.width - 2 * boxMargin;
    const footerBoxHeight = 6;
    const footerBoxY = nextYPosition + 10;
    pdf.rect(footerBoxX, footerBoxY, footerBoxWidth, footerBoxHeight, "F");

    return pdf;
  }

  private getImageAsDataURL(imageSource: string): Promise<string> {
    return this.loadImage(imageSource, "image/jpeg", 0.7);
  }

  private getImagePNGAsDataURL(imageSource: string): Promise<string> {
    return this.loadImage(imageSource, "image/png");
  }

  private loadImage(
    imageSource: string,
    mime: string,
    quality?: number,
  ): Promise<string> {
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
        resolve(canvas.toDataURL(mime, quality));
      };

      img.onerror = (error) => {
        reject("Error loading image: " + error);
      };
    });
  }

  private drawDottedLine(
    pdf: jsPDF,
    startX: number,
    endX: number,
    y: number,
  ): void {
    pdf.setLineDashPattern([1, 1], 0);
    pdf.line(startX, y, endX, y);
    pdf.setLineDashPattern([], 0);
  }

  private splitDecimalParts(total?: number | string): {
    integerPart: string;
    decimalPart: string;
  } {
    const [integerPart, decimalPart] = (total ?? "0").toString().split(".");
    return {
      integerPart: integerPart || "0",
      decimalPart: (decimalPart || "0").padEnd(2, "0"),
    };
  }
}
