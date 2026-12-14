import { CommonModule } from "@angular/common";
import { HttpEventType } from "@angular/common/http";
import { Component, inject } from "@angular/core";
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatDialog } from "@angular/material/dialog";
import { MatExpansionModule, MatAccordion } from "@angular/material/expansion";
import { MatIcon } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatTableModule } from "@angular/material/table";
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { endOfToday, startOfToday } from "date-fns";
import jsPDF from "jspdf";
import { validateEmails } from "../../../common/email.format";
import {
  formatWithCommas,
  formatWithOutPaddingZeros,
} from "../../../common/number.format";
import { CompanyService } from "../../../model/company-service";
import { CreditNote } from "../../../model/credit-note";
import { InvoiceDetail } from "../../../model/invoice";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { convertNumberToWords } from "../invoice.component";
import { EmployeeService } from "../../employees/employee.service";
import { Employee } from "../../../model/employe";
import { InvoiceAmount, Receipt } from "../../../model/receipt";
import { formatDate } from "../../company-services/list-services/list-services.component";
import { callAddFont } from "../../../common/fonts/arabic";
import { addArabicBoldFont } from "../../../common/fonts/arabic-bold";
import { ReceiptModalComponent } from "../receipt-modal/receipt-modal.component";
import { MatSelectModule } from "@angular/material/select";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { EmailAutocompleteDirective } from "../../employees/email-autocomplete-directive";

@Component({
  selector: "app-receipt",
  standalone: true,
  imports: [
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatProgressBarModule,
    CommonModule,
    MatIcon,
    MatTableModule,
    MatDatepickerModule,
    MatSlideToggleModule,
    MatExpansionModule,
    MatAccordion,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatCardModule,
    NgbAlertModule,
    MatSelectModule,
    EmailAutocompleteDirective,
  ],
  templateUrl: "./receipt.component.html",
  styleUrl: "./receipt.component.scss",
})
export class ReceiptComponent {
  receiptForm!: FormGroup;
  emailForm!: FormGroup;
  uploadProgress = 0;
  isProcessing = false;
  isLoading = false;
  displayedColumns: string[] = [
    "receiptNumber",
    "date",
    "paymentMethod",
    "employee",
    "amount",
    "actions",
  ];

  alertMessage: string | null = null;
  panelOpenState = false;
  isFromCompanyDetails = false;
  isFromInvoices = false;
  isFromListServices = false;
  isFromInReviewServices = false;
  isFromCompanyInvoices = false;
  detailUrl = "";
  companyService?: CompanyService;
  receipts: Receipt[] = [];
  employeeName: string | null = null;
  employeeId: string | null = null;
  role: string | null = null;
  dialog = inject(MatDialog);
  isSidebarOpen: boolean = false;
  invoice?: InvoiceDetail;
  selectedEmployee?: Employee | null = null;
  employees: Employee[] = [];
  receiptNumber?: number | string = "";
  receipt?: Receipt;

  receiptSucessMessage =
    "Receipt has been successfully generated. Would you like to send it to the following email(s)?";
  receiptSendStatus = false;
  step: "form" | "success" = "form";
  newReceiptId?: number | string;
  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  paymentMethods: string[] = ["Cash", "Cheque", "Online Transfer"];
  selectedPaymentMethod: any;
  isFromDashboard = false;

  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private router: Router,
    private authService: AuthService,
    private employeeService: EmployeeService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;

    this.isFromCompanyDetails = history.state.isFromCompanyDetails;
    this.isFromListServices = history.state.isFromListServices;
    this.isFromInReviewServices = history.state.isFromInReviewServices;
    this.isFromCompanyInvoices = history.state.isFromCompanyInvoices;
    this.isFromInvoices = history.state.isFromInvoices;
    this.isFromDashboard = history.state.isFromDashboard;

    this.invoice = history.state.invoice;
    this.companyService = history.state.companyService;

    this.employeeName = `${this.authService.getUser()?.firstName} ${
      this.authService.getUser()?.lastName
    }`;
    this.employeeId = `${this.authService.getUser()?.id}`;
    this.detailUrl = `/companies/${this.invoice?.company?.id}`;

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
  }

  ngOnInit(): void {
    this.receiptForm = this.fb.group({
      number: ["", Validators.required],
      date: [startOfToday(), Validators.required],
      paymentMethod: [this.paymentMethods[0], Validators.required],
      chequeDate: [],
      bank: [""],
      chequeNumber: [""],
      being: [" "],
      employee: ["", Validators.required],
      invoiceAmount: ["", Validators.required],
    });

    this.getReceipts();
    this.loadEmployees();
    this.fetchNextReceitpNumber();

    this.emailForm = this.fb.group({
      email: [
        this.invoice?.company?.email ?? "",
        [Validators.required, validateEmails.bind(this)],
      ],
      cc: [null],
    });
  }
  getReceipts() {
    this.isLoading = true;
    this.companyManager.fetchReceipts(this.invoice?.id?.toString()).subscribe({
      next: (receipts) => {
        this.receipts = receipts;
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  loadEmployees() {
    this.isLoading = true;
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => {
        this.isLoading = false;
        this.employees = employees.data || [];
      },
      error: (error) => {
        this.isLoading = false;
      },
    });
  }

  fetchNextReceitpNumber() {
    this.companyManager.fetchNextReceiptNumber().subscribe({
      next: (receiptNumber) => {
        this.receiptNumber = receiptNumber;
        this.receiptForm.patchValue({
          number: receiptNumber,
        });
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  navigateToService(): void {
    const url = `companies/${this.invoice?.company?.id}/service/${this.invoice?.companyServiceId}`;
    this.router.navigate([url], {
      state: {
        companyService: this.companyService,
        isFromCompanyDetails: this.isFromCompanyDetails,
        isFromListServices: this.isFromListServices,
        isFromInReviewServices: this.isFromInReviewServices,
      },
    });
  }

  navigateToInvoice(): void {
    let url = `companies/${this.invoice?.company?.id}/invoice/${this.invoice?.companyServiceId}`;

    this.router.navigate([url], {
      state: {
        company: this.invoice?.company,
        companyService: this.companyService,
        invoice: this.invoice,
        isFromCompanyDetails: this.isFromCompanyDetails,
        isFromListServices: this.isFromListServices,
        isFromInReviewServices: this.isFromInReviewServices,
        isFromCompanyInvoices: this.isFromCompanyInvoices,
        isFromInvoices: this.isFromInvoices,
        isFromDashboard: this.isFromDashboard,
      },
    });
  }

  navigateToInvoices(): void {
    let url = `companies/${this.invoice?.company?.id}/invoices`;
    this.router.navigate([url], {
      state: {
        company: this.invoice?.company,
        companyService: this.companyService,
        isFromCompanyDetails: this.isFromCompanyDetails,
        isFromListServices: this.isFromListServices,
        isFromInReviewServices: this.isFromInReviewServices,
        isFromCompanyInvoices: this.isFromCompanyInvoices,
        isFromInvoices: this.isFromInvoices,
      },
    });
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
    this.step = "form";
    this.receiptSendStatus = false;
  }

  closeAlert() {
    this.alertMessage = null;
  }

  async onUpload(): Promise<void> {
    this.uploadProgress = 1;
    this.isProcessing = false;
    this.receipt = this.receiptForm.value as Receipt;
    let receipt = this.receipt ?? {};

    let pdf = await this.generateReceipt(false);

    const pdfBlob = pdf.output("blob");
    const pdfFile = new File(
      [pdfBlob],
      `Receipt${this.invoice?.invoiceNumber}.pdf`,
      {
        type: "application/pdf",
      },
    );
    receipt.file = pdfFile;

    receipt.invoiceId = this.invoice?.id;
    let invoice: InvoiceAmount = {
      invoiceId: this.invoice?.id,
      amount: receipt?.invoiceAmount,
    };
    receipt.invoices = [];
    receipt.invoices?.push(invoice);
    this.companyManager.addReceiptWithMultipleInvoices(receipt).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.uploadProgress = Math.round((event.loaded / event.total) * 100);
          if (this.uploadProgress >= 100) {
            this.isProcessing = true;
            this.uploadProgress = 0;
          }
        } else if (event.type === HttpEventType.Response) {
          const newReceipt: Receipt = event.body?.receipt as Receipt;
          this.newReceiptId = newReceipt?.id;
          // this.isProcessing = false;
        }
      },
      error: (err) => {
        this.uploadProgress = 0;
        this.alertMessage = err.message || "Upload failed. Please try again.";
        this.isProcessing = false;
      },
      complete: () => {
        this.isProcessing = false;
        this.uploadProgress = 0;
        this.step = "success";
        pdf.save(
          `Receipt-${this.invoice?.company?.name}-${this.invoice?.invoiceNumber}.pdf`,
        );
        this.getReceipts();
        this.fetchNextReceitpNumber();
      },
    });
  }

  async onPreview(): Promise<void> {
    let pdf = await this.generateReceipt(true);

    pdf.save(
      `Preview-Receipt-${this.invoice?.company?.name}-${this.invoice?.invoiceNumber}.pdf`,
    );
  }

  async generateReceipt(isPreview: Boolean): Promise<jsPDF> {
    this.receipt = this.receiptForm.value as Receipt;

    const pdf = new jsPDF();
    const headerUrl = "assets/logo.png";
    let customHeight = 145;
    if (this.showCheckSection()) {
      customHeight = 155;
    }

    pdf.internal.pageSize.height = customHeight;

    let employeeEmail = this.receipt?.employee?.email;
    try {
      const signatureImage = `assets/signs/${employeeEmail?.trim()}.png`;

      const headerDataURL = await this.getImageAsDataURL(headerUrl);
      const signatureDataURL = await this.getImagePNGAsDataURL(signatureImage);
      const img = new Image();
      img.src = headerDataURL;

      return new Promise<jsPDF>((resolve, reject) => {
        img.onload = () => {
          const pdfWidth = pdf.internal.pageSize.getWidth();
          const pdfHeight = pdf.internal.pageSize.getHeight();
          if (isPreview) {
            pdf.setTextColor(220, 220, 220);
            pdf.setFontSize(60);

            pdf.saveGraphicsState();

            const watermarkText = "PREVIEW";

            pdf.text(watermarkText, pdfWidth / 3, pdfHeight / 1.5, {
              angle: 45,
            });
            pdf.restoreGraphicsState();
            pdf.setTextColor(0, 0, 0);
          }

          jsPDF.API.events.push(["addFonts", callAddFont]);
          jsPDF.API.events.push(["addFonts", addArabicBoldFont]);

          const imgWidth = 110;
          const imgHeight = 16;
          pdf.addImage(headerDataURL, "JPEG", 5, 5, imgWidth, imgHeight);

          const rightX = pdfWidth - 10;
          pdf.setFontSize(10);
          pdf.text("Tel: (04) 876 9377", rightX, 8, { align: "right" });
          pdf.text("Mob: +971 52 9750690", rightX, 13, { align: "right" });
          pdf.text("P.O. Box 19389, Dubai, UAE", rightX, 18, {
            align: "right",
          });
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

          pdf.text("درهم", boxX + dirhamsBoxWidth - 2, boxY - 2, {
            align: "right",
          });

          pdf.text("Fils", boxX + dirhamsBoxWidth, boxY - 2);
          pdf.text("فلس", boxX + boxWidth, boxY - 2, { align: "right" });

          const { integerPart, decimalPart } = this.splitDecimalParts(
            this.receipt?.invoiceAmount,
          );
          pdf.setFont("Amiri-Bold");
          pdf.setFontSize(14);
          pdf.text(
            `${formatWithOutPaddingZeros(integerPart)}`,
            boxX + dirhamsBoxWidth / 2,
            boxY + boxHeight / 2 + 2,
            {
              align: "center",
            },
          );

          pdf.setFontSize(12);
          pdf.text(
            `${decimalPart}`,
            boxX + dirhamsBoxWidth + filsBoxWidth / 2,
            boxY + boxHeight / 2 + 2,
            {
              align: "center",
            },
          );

          pdf.setFontSize(10);
          pdf.text("No.", rightX - 15, 55, { align: "right" });

          pdf.setFont("Amiri-Bold");
          pdf.setTextColor(255, 0, 0);
          pdf.setFontSize(14);
          pdf.text(`${this.receiptNumber}`, rightX, 55, { align: "right" });
          pdf.setTextColor(0, 0, 0);

          pdf.setFont("Amiri-Regular");
          pdf.setFontSize(10);
          pdf.text("تاريخ", rightX, 65, { align: "right" });

          const dateText = `${formatDate(this.receipt?.date ?? Date())}`;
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

          const receivedValue = `${this.invoice?.company?.name}`;

          const sumValue = `${convertNumberToWords(
            Number(this.receipt?.invoiceAmount),
            false,
          )}`;

          let paymentMethodValue = `${this.receipt?.paymentMethod}`;

          switch (this.selectedPaymentMethod) {
            case "Cheque":
              paymentMethodValue = `Cheque No: ${this.receipt?.chequeNumber}`;
              break;
            default:
              break;
          }

          const dateValue = `${formatDate(this.receipt?.chequeDate ?? Date())}`;
          const bankNameValue = `${this.receipt?.bank}`;
          const beingValue = `${this.receipt?.being}`;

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
          pdf.text(arabicReceived, rightX, nextYPosition, {
            align: "right",
          });
          nextYPosition += 10;

          // "Sum of Dhs."
          const englishSum = "Sum of Dhs.";
          const arabicSum = "مجموع درهم";
          // pdf.setFont("helvetica", "bold"); // Set to bold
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

          if (this.showCheckSection()) {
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
          const accountantName = `${this.receipt?.employee?.firstName}`;

          const englishAccountant = "Accountant";
          const arabicAccountant = "محاسب";

          pdf.text(englishAccountant, receivedX, nextYPosition);
          this.drawDottedLine(
            pdf,
            receivedX + textWidthWithPadding(englishAccountant),
            receivedX + textWidthWithPadding(englishAccountant) + 60,
            nextYPosition,
          );

          pdf.text(arabicAccountant, rightX / 2, nextYPosition, {
            align: "right",
          });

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

          // Define the box color
          pdf.setFillColor(95, 143, 86);

          // Calculate the position and dimensions for the box
          const boxMargin = 5; // Margin on each side of the box
          const footerBoxX = boxMargin;
          const footerBoxWidth = pdf.internal.pageSize.width - 2 * boxMargin; // Full width minus margins
          const footerBoxHeight = 6; // Height of the box
          const FooterBoxY = nextYPosition + 10; // Position below the text with some space

          // Draw the filled rectangle
          pdf.rect(
            footerBoxX,
            FooterBoxY,
            footerBoxWidth,
            footerBoxHeight,
            "F",
          );
          resolve(pdf);
        };

        this.isLoading = false;
      });
    } catch (error) {
      this.isLoading = false;
      throw new Error("Error generating PDF: " + error);
    }
  }

  showCheckSection() {
    return this.selectedPaymentMethod?.toLowerCase() == "cheque";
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
        const dataURL = canvas.toDataURL("image/jpeg", 0.7);
        resolve(dataURL);
      };

      img.onerror = (error) => {
        reject("Error loading image: " + error);
      };
    });
  }

  getImagePNGAsDataURL(imageSource: string): Promise<string> {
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
        const dataURL = canvas.toDataURL("image/png");
        resolve(dataURL);
      };

      img.onerror = (error) => {
        reject("Error loading image: " + error);
      };
    });
  }

  drawDottedLine(pdf: jsPDF, startX: number, endX: number, y: number): void {
    pdf.setLineDashPattern([1, 1], 0); // Dotted line pattern
    pdf.line(startX, y, endX, y); // Draw the dotted line
    pdf.setLineDashPattern([], 0); // Reset line style
  }

  splitDecimalParts(total?: number | string): {
    integerPart: string;
    decimalPart: string;
  } {
    const [integerPart, decimalPart] = (total ?? "0").toString().split(".");
    return {
      integerPart: integerPart || "0",
      decimalPart: (decimalPart || "0").padEnd(2, "0"), // Ensure two digits
    };
  }

  onSendEmail() {
    let email = this.emailForm?.value?.email?.replace(/\s/g, "");
    let cc = this.emailForm?.value?.cc?.replace(/\s/g, "");
    this.isLoading = true;
    this.companyManager
      .sendReceiptToClient(
        email,
        this.invoice?.id ?? "",
        this.newReceiptId ?? "",
        cc,
      )
      .subscribe({
        next: () => {
          this.receiptSucessMessage = "The receipt has been sent sucessfully";
          this.receiptSendStatus = true;
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  downloadFile(event: Event, receipt: Receipt): void {
    event.stopImmediatePropagation();

    if (receipt.receiptUrl) {
      this.downloadFileFromURL(receipt.receiptUrl);
    } else {
      this.isLoading = true;
      this.companyManager
        .fetchReceiptUrl(this.invoice?.id, receipt.id)
        .subscribe({
          next: (url) => {
            this.isLoading = false;
            this.downloadFileFromURL(url.url);
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong please try again later";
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

  openConfirmDialog(event: Event, receipt: Receipt): void {
    event.stopImmediatePropagation();
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete the Receipt ${receipt.number}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.deleteReceipt(receipt);
      }
    });
  }

  deleteReceipt(receipt: Receipt): void {
    this.isLoading = true;
    this.companyManager
      .removeReceiptWithMultipleInvoices(receipt.id)
      .subscribe({
        next: () => {
          this.receipts = this.receipts?.filter(
            (inv) => inv?.id !== receipt?.id,
          );
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  isAdmin(): boolean {
    return this.role?.toLowerCase() === "superadmin";
  }

  navigateToEditReceipt(receipt: Receipt) {
    const dialogConfig: any = {
      maxWidth: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: { invoice: this.invoice, receipt: receipt },
    };

    const dialogRef = this.dialog.open(ReceiptModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      this.getReceipts();
    });
  }

  onPaymentMethodChange(event: any) {
    this.selectedPaymentMethod = event.value;
  }

  getPaymentMethodString(value: number | string) {
    switch (value) {
      case 1:
      case "1":
        return "Cash";
      case 2:
      case "2":
        return "Cheque";
      case 3:
      case "3":
        return "Online Transfer";
      default:
        return "Cash"; // Optional, to handle cases when no match is found
    }
  }
}
