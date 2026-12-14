import { Component, Inject, inject, Optional } from "@angular/core";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { CommonModule } from "@angular/common";
import { MatIcon } from "@angular/material/icon";
import { MatTableModule } from "@angular/material/table";
import { HttpEventType } from "@angular/common/http";
import { MatDatepickerModule } from "@angular/material/datepicker";
import {
  MatSlideToggleChange,
  MatSlideToggleModule,
} from "@angular/material/slide-toggle";
import _ from "lodash";
import { Service } from "../../../model/service";
import { Company } from "../../../model/company";
import { MatExpansionModule } from "@angular/material/expansion";
import { Router } from "@angular/router";
import { CompanyService } from "../../../model/company-service";
import jsPDF from "jspdf";
import { MatCardModule } from "@angular/material/card";
import { toUser } from "../../../model/user";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from "@angular/material/dialog";

import { validateEmails } from "../../../common/email.format";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { formatWithCommas } from "../../../common/number.format";
import {
  INVOICE_ITEM_OPTIONS,
  InvoiceDetail,
  InvoiceItem,
} from "../../../model/invoice";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { convertNumberToWords } from "../invoice.component";
import { formatDate } from "../../company-services/list-services/list-services.component";
import { MatSelectChange, MatSelectModule } from "@angular/material/select";
import { ConsultancyService } from "../../consultancies/consultancy-service";
import { Consultancy } from "../../../model/consultancy";
import { EventBusService } from "../../../../app/common/event-bus-service";
import { EmailAutocompleteDirective } from "../../employees/email-autocomplete-directive";
import { MatAutocompleteModule } from "@angular/material/autocomplete";

@Component({
  selector: "app-invoice-modal",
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
    MatCardModule,
    NgbAlertModule,
    MatDialogTitle,
    MatDialogContent,
    MatSelectModule,
    EmailAutocompleteDirective,
    MatAutocompleteModule,
  ],
  templateUrl: "./invoice-modal.component.html",
  styleUrl: "./invoice-modal.component.scss",
})
export class InvoiceModalComponent {
  readonly dialogRef = inject(MatDialogRef<InvoiceModalComponent>);
  invoicesForm!: FormGroup;
  emailForm!: FormGroup;
  uploadProgress = 0;
  isLoading = false;
  isLoadingSendMail = false;
  displayedColumns: string[] = [
    "date",
    "invoiceNumber",
    "gross",
    "vat",
    "total",
    "paid",
    "actions",
  ];
  companyServiceId?: string;
  service?: Service;
  company?: Company;
  alertMessage: string | null = null;
  panelOpenState = false;
  isFromCompanyDetails = false;
  isFromInvoice = false;
  isFromListServices = false;
  detailUrl = "";
  companyService?: CompanyService;
  invoiceNumber?: string = "";
  invoices: InvoiceDetail[] = [];
  invoice?: InvoiceDetail;
  employeeName: string | null = null;
  employeeId: string | null = null;
  role: string | null = null;
  dialog = inject(MatDialog);

  invoicesFormArray(): FormArray {
    return this.invoicesForm.get("invoicesFormArray") as FormArray;
  }
  invoiceSucessMessage =
    "Invoice has been successfully generated. Would you like to send it to the following email(s)?";
  invoiceSendStatus = false;
  step: "form" | "success" = "form";
  newInvoiceId?: number | string;
  consultancies: Consultancy[] = [];

  rateColumnX = 10;
  taxableAmountColumnX = 10;
  taxColumnX = 10;
  amountColumnX = 10;
  isProcessing = false;
  invoiceItemOptions: string[] = INVOICE_ITEM_OPTIONS;
  hasPendingRequest = false;
  private isPendingSubmission = false;

  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private router: Router,
    private authService: AuthService,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private consultancyService: ConsultancyService,
    private eventBus: EventBusService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;

    this.invoice = data;
    this.employeeName = `${this.authService.getUser()?.firstName} ${
      this.authService.getUser()?.lastName
    }`;
    this.employeeId = `${this.authService.getUser()?.id}`;
  }

  ngOnInit(): void {
    this.invoicesForm = this.fb.group({
      id: [this.invoice?.id],
      invoiceDate: [
        new Date(this.invoice?.invoiceDate ?? ""),
        Validators.required,
      ],
      invoiceNumber: new FormControl({
        value: this.invoice?.invoiceNumber,
        disabled: true,
      }),
      dueDate: [new Date(this.invoice?.dueDate ?? ""), Validators.required],
      subject: [this.invoice?.subject, Validators.required],
      trnNumber: [this.invoice?.transactionNumber ?? this.company?.trnNumber],
      terms: [this.invoice?.terms, Validators.required],
      isUSD: [this.invoice?.isUSD, Validators.required],
      isForConsultancy: [this.invoice?.isForConsultancy],
      consultancy: [""],
      invoicesFormArray: this.fb.array(
        this.initializeInvoiceItems(this.invoice?.items || []),
      ),
    });

    this.company = this.invoice?.company;

    this.emailForm = this.fb.group({
      email: [
        this.company?.email ?? "",
        [Validators.required, validateEmails.bind(this)],
      ],
      cc: [null],
    });

    this.invoicesFormArray().controls.forEach((group, index) => {
      group
        .get("quantity")
        ?.valueChanges.subscribe(() => this.updateTotalForInvoice(index));
      group
        .get("rate")
        ?.valueChanges.subscribe(() => this.updateTotalForInvoice(index));
      group
        .get("vat")
        ?.valueChanges.subscribe(() => this.updateTotalForInvoice(index));
    });

    this.getConsultanciesOfCompany();

    if (!this.isSuperAdmin() && this.invoice?.id) {
      this.companyManager
        .listEditRequests({ invoiceId: this.invoice.id, status: "PENDING" })
        .subscribe({
          next: (res) => (this.hasPendingRequest = (res.data?.length ?? 0) > 0),
        });
    }
  }

  initializeInvoiceItems(items: InvoiceItem[]): FormGroup[] {
    return items.map((item) =>
      this.fb.group({
        id: [item.id || null],
        invoiceDetailId: [item.invoiceDetailId || null],
        item: [item.item || "", Validators.required],
        rate: [item.rate || "", Validators.required],
        quantity: [item.quantity || "", Validators.required],
        vat: [item.vat || ""],
        total: [item.total || "", Validators.required],
        grossAmount: [item.grossAmount || "", Validators.required],
      }),
    );
  }

  async onPreview(): Promise<void> {
    const invoiceItems: InvoiceItem[] =
      this.invoicesForm.get("invoicesFormArray")?.value || [];

    let updatedInvoice: InvoiceDetail = {
      invoiceNumber: this.invoicesForm?.get("invoiceNumber")?.value,
      dueDate: this.invoicesForm?.get("dueDate")?.value,
      invoiceDate: this.invoicesForm?.get("invoiceDate")?.value,
      transactionNumber: this.invoicesForm?.get("trnNumber")?.value,
      subject: this.invoicesForm?.get("subject")?.value,
      items: invoiceItems,
      id: this.invoicesForm.get("id")?.value,
      isUSD: this.invoicesForm.get("isUSD")?.value ?? false,
      preparedBy: this.employeeName ?? "",
      preparedByID: this.employeeId ?? "",
      terms: this.invoicesForm?.get("terms")?.value,
      isForConsultancy: this.invoicesForm?.get("isForConsultancy")?.value,
      consultancyId: this.invoicesForm?.get("consultancy")?.value?.id,
    };

    let pdf = await this.generateInvoicePDF(updatedInvoice, true);

    pdf.save(`Preview_invoice_${updatedInvoice.invoiceNumber}.pdf`);
  }

  async onUpload(): Promise<void> {
    const invoiceItems: InvoiceItem[] =
      this.invoicesForm.get("invoicesFormArray")?.value || [];

    let updatedInvoice: InvoiceDetail = {
      invoiceNumber: this.invoicesForm?.get("invoiceNumber")?.value,
      dueDate: this.invoicesForm?.get("dueDate")?.value,
      invoiceDate: this.invoicesForm?.get("invoiceDate")?.value,
      transactionNumber: this.invoicesForm?.get("trnNumber")?.value,
      subject: this.invoicesForm?.get("subject")?.value,
      items: invoiceItems,
      id: this.invoicesForm.get("id")?.value,
      isUSD: this.invoicesForm.get("isUSD")?.value ?? false,
      preparedBy: this.employeeName ?? "",
      preparedByID: this.employeeId ?? "",
      terms: this.invoicesForm?.get("terms")?.value,
      isForConsultancy: this.invoicesForm?.get("isForConsultancy")?.value,
      consultancyId: this.invoicesForm?.get("consultancy")?.value?.id,
    };
    updatedInvoice.companyServiceId = this.invoice?.companyServiceId;
    let pdf = await this.generateInvoicePDF(updatedInvoice, false);

    const pdfBlob = pdf.output("blob");
    const pdfFile = new File(
      [pdfBlob],
      `${this.company?.name}-${updatedInvoice.invoiceNumber}.pdf`,
      {
        type: "application/pdf",
      },
    );
    updatedInvoice.file = pdfFile;

    this.uploadProgress = 1;
    this.isProcessing = false;
    this.companyManager.editInvoice(updatedInvoice).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.uploadProgress = Math.round((event.loaded / event.total) * 100);
          if (this.uploadProgress >= 100) {
            this.isProcessing = true;
          }
        } else if (event.type === HttpEventType.Response) {
          this.invoices?.push(event.body.invoice);
          this.invoicesForm.setControl("invoicesFormArray", this.fb.array([]));
          this.step = "success";
        }
      },
      error: (err) => {
        this.uploadProgress = 0;
        this.isProcessing = false;
        this.alertMessage = err.message || "Upload failed. Please try again.";
      },
      complete: () => {
        this.isLoading = false;
        this.isProcessing = false;
        this.uploadProgress = 0;
        pdf.save(`Invoice_${updatedInvoice.invoiceNumber}.pdf`);
      },
    });
  }

  downloadFile(event: Event, invoiceDetail: InvoiceDetail): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager
      .fetchInvoiceUrl(
        this.companyServiceId,
        invoiceDetail.invoiceId,
        invoiceDetail.id,
      )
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

  downloadFileFromURL(url: string) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.click();
  }

  removeFile(index: number): void {
    const invoiceArray = this.invoicesFormArray();
    invoiceArray.at(index).patchValue({ file: null });
  }

  addInvoiceForm() {
    const invoiceGroup = this.fb.group({
      item: ["", { validators: [Validators.required], updateOn: "change" }],
      quantity: [1, { validators: [Validators.required], updateOn: "change" }],
      rate: [{ validators: [Validators.required], updateOn: "change" }],
      grossAmount: [
        0,
        { validators: [Validators.required], updateOn: "change" },
      ],
      vat: [0, { updateOn: "change" }],
      total: [0, { validators: [Validators.required], updateOn: "change" }],
      file: [null],
    });

    this.invoicesFormArray().push(invoiceGroup);

    const index = this.invoicesFormArray().length - 1;

    invoiceGroup
      .get("quantity")
      ?.valueChanges.subscribe(() => this.updateTotalForInvoice(index));

    invoiceGroup
      .get("rate")
      ?.valueChanges.subscribe(() => this.updateTotalForInvoice(index));
    invoiceGroup
      .get("vat")
      ?.valueChanges.subscribe(() => this.updateTotalForInvoice(index));
  }

  removeInvoiceForm(index: number): void {
    this.invoicesFormArray().removeAt(index);
  }

  getFileNameByIndex(index: number): string | null {
    const fileControl = this.invoicesFormArray().at(index).get("file");
    return fileControl?.value ? fileControl.value.name : null;
  }

  updateTotalForInvoice(index: number): void {
    const invoice = this.invoicesFormArray().at(index);

    const rate = Number(invoice.get("rate")?.value) || 0;
    const vat = Number(invoice.get("vat")?.value) || 0;
    const quantity = Number(invoice.get("quantity")?.value) || 1; // Default to 1 if quantity is 0 or undefined

    // Calculate gross amount based on quantity (before VAT)
    let grossAmount = rate * quantity;

    // Calculate total after applying VAT
    let total =
      vat > 0 ? +(grossAmount + (grossAmount * vat) / 100) : grossAmount;

    grossAmount = Number(grossAmount.toFixed(2));
    total = Number(total.toFixed(2));

    // Update form fields
    invoice.patchValue({ grossAmount });
    invoice.patchValue({ total });
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
    this.step = "form";
    this.invoiceSendStatus = false;
  }

  navigateToService(): void {
    const url = `companies/${this.companyService?.companyId}/service/${this.companyService?.id}`;
    this.router.navigate([url], {
      state: {
        companyService: this.companyService,
        isFromCompanyDetails: this.isFromCompanyDetails,
        isFromListServices: this.isFromListServices,
      },
    });
  }

  fetchNextInvoiceNumber() {
    this.companyManager.fetchNextInvoiceNumber().subscribe({
      next: (invoiceNumber) => {
        const currentYear = new Date().getFullYear();
        this.invoiceNumber = `AC/${currentYear}/${invoiceNumber}`;
        this.invoicesForm.patchValue({
          invoiceNumber: this.invoiceNumber,
        });
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  async generateInvoicePDF(
    invoiceDetail: InvoiceDetail,
    isPreview: Boolean,
  ): Promise<jsPDF> {
    const pdf = new jsPDF();
    const headerUrl = "assets/logo.png";
    const sealUrl = "assets/alya-sign.png";

    try {
      const headerDataURL = await this.getImageAsDataURL(headerUrl);
      const sealDataURL = await this.getImageAsDataURL(sealUrl);
      const img = new Image();
      img.src = headerDataURL;

      return new Promise<jsPDF>((resolve, reject) => {
        img.onload = () => {
          const imgWidth = img.width;
          const imgHeight = img.height;

          const pdfWidth = pdf.internal.pageSize.getWidth();
          const pdfHeight = pdf.internal.pageSize.getHeight();
          const aspectRatio = imgHeight / imgWidth;
          // const headerHeight = (pdfWidth * aspectRatio) / 4;
          const headerHeight = 16;

          if (isPreview) {
            pdf.setTextColor(220, 220, 220);
            pdf.setFontSize(85);
            pdf.setFont("helvetica", "bold");

            pdf.saveGraphicsState();

            const watermarkText = "PREVIEW";
            const pdfWidth = pdf.internal.pageSize.getWidth();
            pdf.text(watermarkText, pdfWidth / 3, pdfHeight / 2, { angle: 45 });
            pdf.restoreGraphicsState();
          }

          pdf.setTextColor(0, 0, 0);

          // Add header image (logo) to PDF at the top left
          pdf.addImage(headerDataURL, "JPEG", 10, 10, 110, headerHeight);

          // Add title "TAX INVOICE" to the top right
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(14);
          const taxInvoiceText = "TAX INVOICE";
          const taxInvoiceWidth = pdf.getTextWidth(taxInvoiceText);
          const taxInvoiceX = pdfWidth - taxInvoiceWidth - 10; // Adjusting 10px margin from the right
          pdf.text(taxInvoiceText, taxInvoiceX, 21); // Position near the top-right

          // pdf.setTextColor(8, 31, 92);
          pdf.setFontSize(10);
          pdf.setFont("helvetica", "normal");
          const invoiceNumberText = `${invoiceDetail.invoiceNumber}`;
          const invoiceNumberWidth = pdf.getTextWidth(invoiceNumberText);
          const invoiceNumberX = pdfWidth - invoiceNumberWidth - 10;
          pdf.text(invoiceNumberText, invoiceNumberX, 25);
          pdf.setTextColor(0, 0, 0);

          // Left-align company information below the header
          const companyInfo = [
            "Office No. 1802, Silver Tower",
            "Marasi Drive, Business Bay",
            "Dubai, United Arab Emirates",
            "P.O Box: 19389",
            "TRN 105397535300003",
            "info@alyaauditors.com",
          ];

          const textYPosition = 5 + headerHeight + 12;
          pdf.setFont("helvetica");
          pdf.setFontSize(12);
          const leftMargin = 10;
          let lineSpacing = 4;

          companyInfo.forEach((line, index) => {
            pdf.setFontSize(8);
            pdf.setFont("helvetica");
            pdf.text(line, leftMargin, textYPosition + index * lineSpacing);
          });

          // Bill To Section (Left Side)
          const billToYPosition =
            textYPosition + companyInfo.length * lineSpacing + 10;
          pdf.setFontSize(10);

          pdf.text("Bill To", leftMargin, billToYPosition);

          pdf.setFontSize(8);
          pdf.setTextColor(0, 0, 0);

          const maxWidth = 100; // Set your desired maximum width here

          let currentYPosition = billToYPosition + lineSpacing;

          let isForConsultancy =
            this.invoicesForm.get("isForConsultancy")?.value;
          let selectedConsultancy = this.invoicesForm.get("consultancy")?.value;

          let companyName = isForConsultancy
            ? selectedConsultancy?.name
            : this.company?.name;

          let companyAddress = isForConsultancy
            ? selectedConsultancy?.address
            : this.company?.address;

          // Wrap the company name
          pdf.setFont("helvetica", "bold");
          pdf.text(companyName, leftMargin, currentYPosition);

          currentYPosition += lineSpacing;
          const addressLines: string[] = pdf.splitTextToSize(
            companyAddress,
            maxWidth,
          );
          addressLines.forEach((line: string, index: number) => {
            pdf.setFont("helvetica", "normal");
            pdf.text(line, leftMargin, currentYPosition + index * lineSpacing);
          });
          currentYPosition += addressLines.length * lineSpacing;

          // Add TRN below the address if it exists
          if (invoiceDetail.transactionNumber) {
            const trnText = `TRN ${invoiceDetail.transactionNumber}`;
            const trnLines: string[] = pdf.splitTextToSize(trnText, maxWidth);
            trnLines.forEach((line: string, index: number) => {
              pdf.setFont("helvetica", "normal");
              pdf.text(
                line,
                leftMargin,
                currentYPosition + index * lineSpacing,
              );
            });
            currentYPosition += trnLines.length * lineSpacing;
          }

          const rightMargin = pdfWidth - 60;
          const invoiceDetailsYPosition = billToYPosition;

          const invoiceDetails = [
            {
              label: "Invoice Date:",
              value: formatDate(invoiceDetail.invoiceDate ?? ""),
            },
            { label: "Terms:", value: invoiceDetail.terms },
            {
              label: "Due Date:",
              value: formatDate(invoiceDetail.dueDate ?? ""),
            },
            {
              label: "Place of Supply:",
              value: "Dubai",
            },
          ];

          let currentYPositionForInvoiceDetail = invoiceDetailsYPosition;

          invoiceDetails.forEach((detail) => {
            pdf.setFont("helvetica", "normal");
            pdf.text(
              detail.label,
              rightMargin,
              currentYPositionForInvoiceDetail,
            );

            pdf.setFont("helvetica");
            pdf.setTextColor(0, 0, 0);

            // Set max width for wrapping
            const maxTextWidth =
              pdf.internal.pageSize.getWidth() - rightMargin - 30;
            const wrappedText = pdf.splitTextToSize(
              detail.value ?? "",
              maxTextWidth,
            );

            // Print multiline text
            pdf.text(
              wrappedText,
              rightMargin + 22,
              currentYPositionForInvoiceDetail,
            );

            // Adjust Y position for next entry
            currentYPositionForInvoiceDetail +=
              wrappedText.length * lineSpacing;
          });

          // Subject Section

          const subjectYPosition =
            currentYPositionForInvoiceDetail > currentYPosition
              ? currentYPositionForInvoiceDetail + 5
              : currentYPosition + 5;
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(10);
          pdf.text("Subject:", leftMargin, subjectYPosition);
          pdf.setFont("helvetica", "normal");
          pdf.setTextColor(0, 0, 0);

          const maxTextWidthForSubject =
            pdf.internal.pageSize.getWidth() - leftMargin - 20; // Adjust the right margin

          // Split text into multiple lines
          const subjectText = invoiceDetail.subject ?? "";
          const subjectLines = pdf.splitTextToSize(
            subjectText,
            maxTextWidthForSubject,
          );

          pdf.text(subjectLines, leftMargin, subjectYPosition + lineSpacing);
          let tableStartY =
            subjectYPosition + 5 + subjectLines.length * lineSpacing;

          let unitHeaderLabel = "(AED)";
          if (Boolean(invoiceDetail.isUSD)) {
            unitHeaderLabel = "(USD)";
          }
          const columnWidths: number[] = [10, 40, 10, 20, 30, 20, 25, 25];

          this.drawTableHeaders(pdf, tableStartY, unitHeaderLabel);

          // Table Content with Serial Numbers
          pdf.setFontSize(10);
          pdf.setFont("helvetica", "normal");
          pdf.setTextColor(0, 0, 0);
          let currentY = tableStartY + 17;

          let invoiceTotal: number = 0;
          let taxTotal: number = 0;
          let grossTotal: number = 0;

          invoiceDetail?.items?.forEach((item, index) => {
            let taxAmount = Number(
              (Number(item?.grossAmount) * (Number(item?.vat) / 100)).toFixed(
                2,
              ),
            );
            invoiceTotal += Number(Number(item.total).toFixed(2));
            taxTotal += taxAmount;
            grossTotal += Number(Number(item.grossAmount).toFixed(2));

            // Round totals after each addition to maintain two decimal precision
            taxTotal = Number(taxTotal.toFixed(2));
            grossTotal = Number(grossTotal.toFixed(2));
            invoiceTotal = Number(invoiceTotal.toFixed(2));

            let itemRate = Number(Number(item.rate).toFixed(2));
            let itemGrossAmount = Number(Number(item.grossAmount).toFixed(2));
            let itemAmount = Number(Number(item.total).toFixed(2));
            let currentX = 10;
            const row = [
              (index + 1).toString(),
              item.item ?? "",
              item.quantity, // Ensures rate is rounded to two decimal places
              formatWithCommas(itemRate),
              formatWithCommas(itemGrossAmount),
              `${formatWithCommas(item.vat ?? 0)}%`,
              formatWithCommas(taxAmount),
              formatWithCommas(itemAmount),
            ];

            const maxItemWidth = columnWidths[1] - 10;

            let rowHeight = 7; // Default row height
            const itemColumnIndex = 1;

            row.forEach((cell, i) => {
              if (i === 1 || i === 2 || i === 0) {
                const lines = pdf.splitTextToSize(String(cell), maxItemWidth);
                rowHeight = Math.max(rowHeight, lines.length * 7);
              }
            });

            if (currentY + rowHeight > pdfHeight - 20) {
              pdf.addPage();

              tableStartY = 20;
              this.drawTableHeaders(pdf, 20, unitHeaderLabel);
              currentY = tableStartY + 17;
              pdf.setFontSize(10);
              pdf.setFont("helvetica", "normal");
              pdf.setTextColor(0, 0, 0);
            }

            currentX = 10;
            rowHeight = 7;
            row.forEach((cell, i) => {
              if (i === itemColumnIndex || i === 2 || i === 0) {
                const lines = pdf.splitTextToSize(String(cell), maxItemWidth);
                const LINE_SPACING = 6;

                lines.forEach((line: string, j: number) => {
                  pdf.text(line, currentX + 2, currentY + j * LINE_SPACING);
                });
                rowHeight = Math.max(rowHeight, lines.length * LINE_SPACING);
              } else {
                const text = String(cell);
                const textWidth = pdf.getTextWidth(text);
                const rightAlignedX =
                  currentX + columnWidths[i] - textWidth - 2;
                pdf.text(text, rightAlignedX, currentY);
              }
              currentX += columnWidths[i];
            });

            currentY += rowHeight;
          });

          if (Boolean(invoiceDetail.isUSD)) {
            if (currentY + 40 > pdfHeight - 20) {
              pdf.addPage();
              currentY = 20;
            }
          } else {
            if (currentY + 20 > pdfHeight - 20) {
              pdf.addPage();
              currentY = 25;
            }
          }

          pdf.setLineWidth(0.5);
          pdf.setDrawColor(128, 128, 128);
          pdf.line(10, currentY, pdfWidth - 10, currentY);

          const summaryYPosition = currentY + 10;

          pdf.setFont("helvetica", "normal");

          const subTotalText = "Sub Total:";
          const subTotalTextWidth = pdf.getTextWidth(subTotalText);
          const subTotalX =
            this.rateColumnX + columnWidths[3] - subTotalTextWidth - 2;
          pdf.text(subTotalText, subTotalX, summaryYPosition);

          // Gross Total (right aligned under Taxable Amount column)
          const grossTotalText = formatWithCommas(grossTotal.toFixed(2));
          const grossTotalWidth = pdf.getTextWidth(grossTotalText);
          const grossTotalX =
            this.taxableAmountColumnX + columnWidths[4] - grossTotalWidth - 2;
          pdf.text(grossTotalText, grossTotalX, summaryYPosition);

          // Tax Total (right aligned under Tax Amount column)
          const taxTotalText = formatWithCommas(taxTotal.toFixed(2));
          const taxTotalWidth = pdf.getTextWidth(taxTotalText);
          const taxTotalX =
            this.taxColumnX + columnWidths[6] - taxTotalWidth - 2;
          pdf.text(taxTotalText, taxTotalX, summaryYPosition);

          // Invoice Total (right aligned under Gross Amount column)
          const totalText = formatWithCommas(invoiceTotal.toFixed(2));
          const totalWidth = pdf.getTextWidth(totalText);
          const totalX = this.amountColumnX + columnWidths[7] - totalWidth - 2;
          pdf.text(totalText, totalX, summaryYPosition);

          // Draw line below totals
          const lineYPosition = summaryYPosition + 5;
          pdf.setLineWidth(0.5);
          pdf.setDrawColor(128, 128, 128);
          pdf.line(10, lineYPosition, pdfWidth - 10, lineYPosition);

          let amountInWords = convertNumberToWords(
            invoiceTotal,
            Boolean(invoiceDetail.isUSD),
          );

          let amountInWordsWithCurrency;
          if (Boolean(invoiceDetail.isUSD)) {
            amountInWordsWithCurrency = `Total Amount: USD ${amountInWords}`;
          } else {
            amountInWordsWithCurrency = `Total Amount: AED ${amountInWords}`;
          }

          const maxTextWidth = 120; // Adjust this based on page layout

          // Set Y position for amount in words text
          const amountInWordsYPosition = summaryYPosition + 15;

          // Display amount in words with currency with wrapping
          pdf.setFont("helvetica", "bold");
          pdf.text(
            amountInWordsWithCurrency,
            leftMargin,
            amountInWordsYPosition,
            {
              maxWidth: maxTextWidth,
            },
          );

          const totalDueLabel = "Total Due:";
          const totalDueLabelWidth = pdf.getTextWidth(totalDueLabel);
          const totalDueValueWidth = pdf.getTextWidth(
            formatWithCommas(invoiceTotal),
          );

          const totalDueLabelX =
            this.amountColumnX +
            columnWidths[7] -
            totalDueLabelWidth -
            totalDueValueWidth -
            5;
          pdf.text(totalDueLabel, totalDueLabelX, amountInWordsYPosition);
          pdf.text(
            formatWithCommas(invoiceTotal.toFixed(2)),
            totalX,
            amountInWordsYPosition,
          );

          let taxAmountInWords = convertNumberToWords(
            taxTotal,
            Boolean(invoiceDetail.isUSD),
          );

          let taxAmountInWordsWithCurrency;

          if (Boolean(invoiceDetail.isUSD)) {
            taxAmountInWordsWithCurrency = `Vat Amount: USD ${taxAmountInWords}`;
          } else {
            taxAmountInWordsWithCurrency = `Vat Amount: AED ${taxAmountInWords}`;
          }
          const taxAmountInWordsYPosition = amountInWordsYPosition + 9;

          pdf.text(
            taxAmountInWordsWithCurrency,
            leftMargin,
            taxAmountInWordsYPosition,
          );

          let USDRateTextYPosition = taxAmountInWordsYPosition;
          currentY = taxAmountInWordsYPosition;
          if (Boolean(invoiceDetail.isUSD)) {
            USDRateTextYPosition = USDRateTextYPosition + 10;

            let invoiceTotalInAED: number = 0;
            invoiceTotalInAED = invoiceTotal * 3.6725;
            invoiceTotalInAED = Number(invoiceTotalInAED.toFixed(2));
            pdf.text(
              `Total Amount in AED: ${invoiceTotalInAED}`,
              leftMargin,
              USDRateTextYPosition,
            );
            USDRateTextYPosition = USDRateTextYPosition + 5;
            pdf.text("1 USD = 3.6725 AED", leftMargin, USDRateTextYPosition);
            currentY = USDRateTextYPosition;
          }

          if (currentY + 70 > pdfHeight - 20) {
            pdf.addPage();
            currentY = 20;
          }

          pdf.setFont("helvetica", "normal");
          // Key-value pairs for account information
          const keys = [
            "Account holder:",
            "A/c No:",
            "Bank Name:",
            "Swift Code:",
            "IBAN:",
          ];

          // const values = [
          //   "ALYA NEXUS AUDITING LLC",
          //   "10553431041001",
          //   "ADCB",
          //   "ADCBAEAA",
          //   "AE330030010553431041001",
          // ];

          const values = [
            "ALYA NEXUS AUDITING LLC",
            "1015951721801",
            "Emirates NBD",
            "EBILAEADXXX",
            "AE180260001015951721801",
          ];

          // Positioning for the account details section
          let accountInfoX = leftMargin;
          let accountInfoY = currentY + 10;

          // lineSpacing =
          // Set font for account details
          pdf.setFont("helvetica", "normal");

          // Loop through keys and values and render each as a row
          for (let i = 0; i < keys.length; i++) {
            pdf.text(keys[i], accountInfoX, accountInfoY);
            pdf.text(values[i], accountInfoX + 40, accountInfoY); // 50 offset to align values to the right of keys
            accountInfoY += lineSpacing;
          }

          // Image for signature and logo
          const signatureLogoX = accountInfoX + 130; // Position image to the right
          const signatureLogoY = currentY + 5;
          const imageWidth = 50; // Adjust width as needed
          const imageHeight = 44; // Adjust height as needed

          // Add image to PDF
          pdf.addImage(
            sealDataURL,
            "JPEG",
            signatureLogoX,
            signatureLogoY,
            imageWidth,
            imageHeight,
          );

          // Text for authorized signature below the signature logo
          const textBelowImageY = signatureLogoY + imageHeight + 5; // Position text slightly below the image
          pdf.setFont("helvetica", "bold");

          pdf.text("Bibin Jose FCA", signatureLogoX, textBelowImageY);

          pdf.setFont("helvetica", "normal");
          pdf.text("Authorized Signature", signatureLogoX, textBelowImageY + 5); // Position slightly below the first line of text
          pdf.setTextColor(0, 0, 0);
          // Define position for "Prepared By" section on the left side
          const preparedByX = leftMargin; // Align with the left margin
          const preparedByY = accountInfoY + 5; // Adjust Y-position as needed, based on the last element of the key-value section

          // Display "Prepared By" and "Bincy Eldhose"
          pdf.setFont("helvetica", "bold");
          pdf.text("Prepared By:", preparedByX, preparedByY);

          pdf.setFont("helvetica", "normal");
          pdf.text(this.employeeName ?? "", preparedByX, preparedByY + 5); // Slightly below "Prepared By"

          // Define position for "Declaration" section
          const declarationY = textBelowImageY + 15; // Position below "Prepared By" section

          // Display "Declaration" heading
          pdf.setFont("helvetica", "bold");
          pdf.text("Declaration:", preparedByX, declarationY);

          // Display declaration text
          const declarationText =
            "We declare that this invoice shows the actual price of the services described and that all particulars are true and correct.";
          pdf.setFont("helvetica", "normal");

          // Set the declaration text with word wrapping if needed (use an appropriate width for wrapping)
          const declarationTextY = declarationY + 5; // Slightly below "Declaration"
          pdf.text(declarationText, preparedByX, declarationTextY, {
            maxWidth: 180,
          }); // Adjust `maxWidth` for wrapping within page width
          this.addPageNumbers(pdf);
          resolve(pdf);
        };

        img.onerror = (error) => {
          reject("Error loading header image: " + error);
        };
      });
    } catch (error) {
      throw new Error("Error generating PDF: " + error);
    }
  }

  drawTableHeaders(
    pdf: jsPDF,
    tableStartY: number,
    unitHeaderLabel: string,
  ): void {
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const headers = [
      "#",
      "Item & Description",
      "Qty",
      "Rate",
      "        Amount",
      "Tax Rate",
      "Tax Amount",
      "Gross Amount",
    ];
    //Remove this after getting the TRN Number
    let unitHeaderLabelForAmount = `         ${unitHeaderLabel}`;
    const unitHeaders = [
      "",
      "",
      "",
      unitHeaderLabel,
      unitHeaderLabelForAmount,
      "",
      unitHeaderLabel,
      unitHeaderLabel,
    ];

    const columnWidths = [10, 40, 10, 20, 30, 20, 25, 25];

    let currentX = 10;
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(255, 255, 255);
    pdf.setFillColor(58, 56, 56);
    pdf.rect(10, tableStartY, pdfWidth - 20, 12, "F");

    headers.forEach((header, index) => {
      if (index === 1) {
        pdf.text(header, currentX + 2, tableStartY + 5);
      } else {
        const maxWidth = columnWidths[index];
        const textWidth = pdf.getTextWidth(header);
        const startX = currentX + (maxWidth - textWidth) / 2;

        pdf.text(header, startX, tableStartY + 5);

        if (index === 3) {
          this.rateColumnX = currentX;
        }
        if (index === 4) {
          this.taxableAmountColumnX = currentX;
        }
        if (index === 6) {
          this.taxColumnX = currentX;
        }
        if (index === 7) {
          this.amountColumnX = currentX;
        }
      }

      currentX += columnWidths[index];
    });

    currentX = 10;

    pdf.setFontSize(8);

    unitHeaders.forEach((header, index) => {
      const maxWidth = columnWidths[index]; // Width of the current column
      const textWidth = pdf.getTextWidth(header); // Calculate text width
      const startX = currentX + (maxWidth - textWidth) / 2; // Center the text

      pdf.text(header, startX, tableStartY + 9); // Y-position is maintained

      // pdf.text(header, currentX + 2, tableStartY + 9);

      currentX += columnWidths[index];
    });
  }

  addPageNumbers(pdf: jsPDF): void {
    const totalPages = pdf.internal.pages.length - 1;
    pdf.setFontSize(10);
    pdf.setTextColor(100); // Gray color for page numbers

    for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
      pdf.setPage(pageNumber);
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const pageText = `Page ${pageNumber} of ${totalPages}`;
      const textWidth = pdf.getTextWidth(pageText);

      // Align page number to the right at the bottom
      pdf.text(pageText, pageWidth - textWidth - 10, pageHeight - 10);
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

  getUserDetail() {
    this.authService.getUserDetail().subscribe({
      next: (response) => {
        const currentUser = this.authService.getUser();
        if (currentUser) {
          const user = toUser(response);
          currentUser.role = user.role;
          currentUser.employeeId = user.employeeId;

          this.authService.clearUser();
          this.authService.saveUser(currentUser);
          this.employeeName = `${user?.firstName} ${user?.lastName}`;
          this.employeeId = `${user.id}`;
          if (this.role !== user.role?.toLowerCase()) {
            this.eventBus.emit({
              type: "UPDATE_NAV_ITEMS",
            });
          }
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  disableEditPaidStatus(): boolean {
    return true;
  }

  getInvoiceStatus(status: number | string): string {
    switch (status) {
      case 1:
      case "1":
        return "Yes";
      case 0:
      case "0":
        return "No";
      default:
        return "No";
    }
  }

  onSendEmail() {
    let email = this.emailForm?.value?.email?.replace(/\s/g, "");
    let cc = this.emailForm?.value?.cc?.replace(/\s/g, "");
    this.isLoadingSendMail = true;
    this.companyManager
      .sendInvoiceToClient(email, this.invoice?.id ?? "", cc)
      .subscribe({
        next: () => {
          this.invoiceSucessMessage = "The invoice has been sent sucessfully";
          this.invoiceSendStatus = true;
          this.isLoadingSendMail = false;
          this.dialogRef.close();
        },
        error: (error) => {
          this.isLoadingSendMail = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "superadmin"
    );
  }

  getConsultanciesOfCompany() {
    this.consultancyService
      .getConsultanciesOfCompany(this.company?.id ?? "")
      .subscribe({
        next: (consultancies) => {
          this.consultancies = consultancies;
          if (consultancies.length > 0) {
            let selectedConsultancy = this.consultancies.find(
              (consultancy) => consultancy.id === this.invoice?.consultancyId,
            );

            this.invoicesForm.patchValue({
              consultancy: selectedConsultancy,
            });
            this.invoicesForm.patchValue({
              trnNumber: selectedConsultancy?.trnNumber,
            });
          }
        },
      });
  }

  onConsultancyChange(event: MatSelectChange) {
    this.invoicesForm.patchValue({ trnNumber: event.value.trnNumber });
  }

  onConsultancyToggle(event: MatSlideToggleChange) {
    if (event.checked) {
      this.invoicesForm.patchValue({
        consultancy: this.consultancies[0] || null,
      });
      this.invoicesForm.patchValue({
        trnNumber: this.consultancies[0]?.trnNumber,
      });
    } else {
      this.invoicesForm.patchValue({ trnNumber: this.company?.trnNumber });
      this.invoicesForm.patchValue({
        consultancy: null,
      });
    }
  }

  onCancel() {
    this.dialogRef.close();
  }

  getFilteredItems(value: string | null): string[] {
    const search = (value ?? "").toString().trim().toLowerCase();
    if (!search) return this.invoiceItemOptions;
    return this.invoiceItemOptions.filter((o) =>
      o.toLowerCase().includes(search),
    );
  }

  // optional: on blur, snap "audit fees" -> "Audit Fees"
  normalizeItem(index: number): void {
    const ctrl = this.invoicesFormArray().at(index).get("item");
    const typed = (ctrl?.value ?? "").toString().trim();
    const match = this.invoiceItemOptions.find(
      (o) => o.toLowerCase() === typed.toLowerCase(),
    );
    if (match && match !== ctrl?.value) ctrl?.setValue(match);
  }

  isSuperAdmin(): boolean {
    return this.role === "superadmin"; // must match DIRECT_EDIT_ROLES on the backend
  }
}
