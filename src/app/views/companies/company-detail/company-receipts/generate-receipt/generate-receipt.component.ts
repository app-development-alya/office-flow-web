import { CommonModule } from "@angular/common";
import { HttpEventType } from "@angular/common/http";
import { Component, inject, Inject, Optional } from "@angular/core";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  FormsModule,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import {
  MatDialogActions,
  MatDialogTitle,
  MatDialogContent,
  MAT_DIALOG_DATA,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import jsPDF from "jspdf";
import { validateEmails } from "../../../../../../app/common/email.format";
import { callAddFont } from "../../../../../../app/common/fonts/arabic";
import { addArabicBoldFont } from "../../../../../../app/common/fonts/arabic-bold";
import { formatWithCommas } from "../../../../../../app/common/number.format";
import { Employee } from "../../../../../../app/model/employe";
import { InvoiceDetail } from "../../../../../../app/model/invoice";
import { Receipt, InvoiceAmount } from "../../../../../../app/model/receipt";
import { EmployeeService } from "../../../../../../app/views/employees/employee.service";
import { convertNumberToWords } from "../../../../../../app/views/invoice/invoice.component";
import { ReceiptModalComponent } from "../../../../../../app/views/invoice/receipt-modal/receipt-modal.component";
import { CompanyManager } from "../../../company.manager";
import { formatDate } from "../../../../company-services/list-services/list-services.component";
import { Company } from "../../../../../model/company";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { map, Observable, startWith } from "rxjs";
import { InvoiceFilterRequest } from "../../../../../model/invoice-filter-request";
import { subDays, startOfToday, endOfToday } from "date-fns";
import { Pagination } from "../../../../../model/company-service";
import { EmailAutocompleteDirective } from "../../../../employees/email-autocomplete-directive";

@Component({
  selector: "app-generate-receipt",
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
    MatDatepickerModule,
    MatProgressBarModule,
    NgbAlertModule,
    FormsModule,
    EmailAutocompleteDirective,
  ],
  templateUrl: "./generate-receipt.component.html",
  styleUrl: "./generate-receipt.component.scss",
})
export class GenerateReceiptComponent {
  readonly dialogRef = inject(MatDialogRef<ReceiptModalComponent>);
  company?: Company;
  receiptForm: FormGroup;
  paymentMethods: string[] = ["Cash", "Cheque", "Online Transfer"];
  selectedPaymentMethod?: string | null = null;
  selectedEmployee?: Employee | null = null;
  employees: Employee[] = [];

  isLoading = false;
  alertMessage: string | null = null;
  receiptNumber?: number | string = "";
  uploadProgress = 0;
  step: "form" | "success" = "form";
  emailForm: FormGroup;
  receiptSucessMessage =
    "Receipt has been successfully edited. Would you like to send the receipt to the following email(s)?";
  receiptSendStatus = false;

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedInvoices: InvoiceAmount[] = [];
  get invoiceInputControl(): FormControl {
    return this.receiptForm.get("invoiceInput") as FormControl;
  }
  filteredInvoices: Observable<InvoiceAmount[]> = new Observable<
    InvoiceAmount[]
  >();
  invoices: InvoiceAmount[] = [];
  currentFilter: InvoiceFilterRequest;
  filter: InvoiceFilterRequest;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 999999,
  };
  newReceiptId?: number | string;
  totalAmount: number = 0;
  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private employeeService: EmployeeService,
    private companyManager: CompanyManager,
  ) {
    this.company = data.company;

    this.receiptForm = this.fb.group({
      number: ["", Validators.required],
      date: [startOfToday(), Validators.required],
      paymentMethod: [this.paymentMethods[0], Validators.required],
      chequeDate: [],
      bank: [""],
      chequeNumber: [""],
      being: [" "],
      employee: ["", Validators.required],
      invoiceInput: ["", Validators.required],
    });

    this.emailForm = this.fb.group({
      email: [
        this.company?.email ?? "",
        [Validators.required, validateEmails.bind(this)],
      ],
      cc: [null],
    });

    this.filter = {
      paid: null,
      categories: [],
      employees: [],
      companies: [],
      fromDate: subDays(startOfToday(), 365).toISOString(),
      toDate: endOfToday().toISOString(),
    };
    this.currentFilter = this.filter;

    this.loadEmployees();
    this.loadInvoices();
    this.fetchNextReceitpNumber();
  }

  onCancel() {
    this.dialogRef.close();
  }

  onPaymentMethodChange(event: any) {
    this.selectedPaymentMethod = event.value;
  }

  showCheckSection() {
    return this.selectedPaymentMethod?.toLowerCase() == "cheque";
  }

  loadInvoices() {
    this.isLoading = true;
    this.companyManager
      .fetchAllInvoices(this.currentFilter, this.pagination)
      .subscribe({
        next: (invoices) => {
          this.invoices =
            invoices.data?.map((invoice) => ({
              invoiceNumber: invoice.invoiceNumber,
              invoiceId: invoice.id,
              amount: invoice.total,
            })) ?? [];

          this.filteredInvoices = this.invoiceInputControl.valueChanges.pipe(
            startWith(""),
            map((value) => this._filter(value)),
          );

          this.invoiceInputControl.setValue(this.selectedInvoices);
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  private _filter(value: string | InvoiceAmount): InvoiceAmount[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (
      typeof value === "object" &&
      value !== null &&
      "invoiceNumber" in value
    ) {
      filterValue =
        (value as InvoiceAmount)?.invoiceNumber?.toLowerCase() ?? "";
    } else {
      filterValue = "";
    }

    return this.invoices.filter((invoice) =>
      invoice.invoiceNumber?.toLowerCase().includes(filterValue),
    );
  }

  removeInvoice(invoice: InvoiceAmount): void {
    const index = this.selectedInvoices.indexOf(invoice);

    if (index >= 0) {
      this.selectedInvoices.splice(index, 1);
    }
    this.invoiceInputControl.setValue(this.selectedInvoices);
    this.filteredInvoices = this.invoiceInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value)),
    );
    this.calculateTotal();
  }

  selectInvoice(event: MatAutocompleteSelectedEvent): void {
    const selectedInvoice = this.invoices.find(
      (invoice) =>
        invoice?.invoiceNumber?.trim() === event.option.viewValue.trim(),
    );

    if (selectedInvoice && !this.selectedInvoices.includes(selectedInvoice)) {
      this.selectedInvoices.push(selectedInvoice);
    }

    this.invoiceInputControl.setValue(selectedInvoice);
    event.option.deselect();
    this.filteredInvoices = this.invoiceInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value)),
    );
    this.calculateTotal();
  }

  async generateReceipt(receipt: Receipt, isPreview: Boolean): Promise<jsPDF> {
    const pdf = new jsPDF();
    const headerUrl = "assets/logo.png";
    let customHeight = 145;
    if (this.showCheckSection()) {
      customHeight = 155;
    }

    pdf.internal.pageSize.height = customHeight;

    jsPDF.API.events.push(["addFonts", callAddFont]);
    jsPDF.API.events.push(["addFonts", addArabicBoldFont]);
    let employeeEmail = receipt?.employee?.email;
    try {
      const signatureImage = `assets/signs/${employeeEmail?.trim()}.png`;

      const headerDataURL = await this.getImageAsDataURL(headerUrl);

      // const signatureDataURL = await this.getImagePNGAsDataURL(signatureImage);

      var signatureDataURL: string | null = null;
      const email = employeeEmail?.trim();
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
            receipt.invoiceAmount,
          );
          pdf.setFont("Amiri-Bold");
          pdf.setFontSize(14);
          pdf.text(
            `${formatWithCommas(integerPart)}`,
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
          pdf.text(`${receipt.number}`, rightX, 55, { align: "right" });
          pdf.setTextColor(0, 0, 0);

          pdf.setFont("Amiri-Regular");
          pdf.setFontSize(10);
          pdf.text("تاريخ", rightX, 65, { align: "right" });

          const dateText = `${formatDate(receipt?.date ?? Date())}`;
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

          const receivedValue = `${this.company?.name}`;

          const sumValue = `${convertNumberToWords(
            Number(receipt.invoiceAmount),
            false,
          )}`;

          let paymentMethodValue = `${receipt?.paymentMethod}`;

          switch (this.selectedPaymentMethod) {
            case "Cheque":
              paymentMethodValue = `Cheque No: ${receipt?.chequeNumber}`;
              break;
            default:
              break;
          }

          const dateValue = `${formatDate(receipt?.chequeDate ?? Date())}`;
          const bankNameValue = `${receipt?.bank}`;
          const beingValue = `${receipt?.being}`;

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
          const accountantName = `${receipt?.employee?.firstName}`;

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

          if (signatureDataURL) {
            const signatureWidth = 15;
            const signatureHeight = 15;
            pdf.addImage(
              signatureDataURL,
              "PNG",
              signatureX + textWidthWithPadding(englishSignature),
              nextYPosition - 15,
              signatureWidth,
              signatureHeight,
            );
          }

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
    const [integerPart, decimalPart] = (total ?? "0").toString()?.split(".");
    return { integerPart: integerPart || "0", decimalPart: decimalPart || "0" };
  }

  loadEmployees() {
    this.isLoading = true;
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => {
        this.isLoading = false;
        this.employees = employees.data || [];
      },
      error: () => {
        this.isLoading = false;
      },
    });
  }

  async onPreview(): Promise<void> {
    let receipt = this.receiptForm.value as Receipt;
    receipt.invoiceAmount = this.totalAmount;
    receipt.number = this.receiptNumber;
    let pdf = await this.generateReceipt(receipt, true);

    pdf.save(`Preview-Receipt-${this.company?.name}-${this.receiptNumber}.pdf`);
  }

  async onUpload(): Promise<void> {
    this.uploadProgress = 1;

    let receipt = this.receiptForm.value as Receipt;
    receipt.invoices = [];
    receipt.invoices = this.selectedInvoices;

    receipt.invoiceAmount = this.totalAmount;

    let pdf = await this.generateReceipt(receipt, false);

    const pdfBlob = pdf.output("blob");
    const pdfFile = new File([pdfBlob], `Receipt${this.receiptNumber}.pdf`, {
      type: "application/pdf",
    });
    receipt.file = pdfFile;

    this.companyManager.addReceiptWithMultipleInvoices(receipt).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.uploadProgress = Math.round((event.loaded / event.total) * 100);
        } else if (event.type === HttpEventType.Response) {
          const newReceipt: Receipt = event.body?.receipt as Receipt;
          this.newReceiptId = newReceipt?.id;
        }
      },
      error: (err) => {
        this.uploadProgress = 0;
        this.alertMessage = err.message || "Upload failed. Please try again.";
      },
      complete: () => {
        this.isLoading = false;
        this.uploadProgress = 0;
        this.step = "success";
        pdf.save(`${this.company?.name}-${this.receiptNumber}.pdf`);
      },
    });
  }

  onSendEmail() {
    let email = this.emailForm?.value?.email?.replace(/\s/g, "");
    let cc = this.emailForm?.value?.cc?.replace(/\s/g, "");
    this.isLoading = true;
    this.companyManager
      .sendReceiptToClientWithMultipleInvoices(
        email,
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

  closeAlert() {
    this.alertMessage = null;
  }

  getPaymentMethodIndex(value: number | string) {
    switch (value) {
      case 1:
      case "1":
        return 0;
      case 2:
      case "2":
        return 1;
      case 3:
      case "3":
        return 2;
      default:
        return 0;
    }
  }

  calculateTotalAmount(invoices: InvoiceAmount[]): number {
    if (!invoices || invoices.length === 0) return 0;

    return invoices
      .map((invoice) => Number(invoice.amount) || 0) // Ensure each amount is treated as a number
      .reduce((acc, curr) => acc + curr, 0); // Sum all the amounts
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

  calculateTotal() {
    this.totalAmount = this.selectedInvoices.reduce(
      (sum, invoice) => sum + (Number(invoice.amount) || 0),
      0,
    );
  }
}
