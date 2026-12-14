import { CommonModule } from "@angular/common";
import { HttpEventType } from "@angular/common/http";
import { Component, inject } from "@angular/core";
import {
  FormArray,
  FormBuilder,
  FormControl,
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
import jsPDF from "jspdf";
import { validateEmails } from "../../../common/email.format";
import { formatWithCommas } from "../../../common/number.format";
import { Company } from "../../../model/company";
import { CompanyService } from "../../../model/company-service";
import {
  INVOICE_ITEM_OPTIONS,
  InvoiceDetail,
  InvoiceItem,
} from "../../../model/invoice";
import { Service } from "../../../model/service";
import { toUser } from "../../../model/user";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { convertNumberToWords } from "../invoice.component";
import { endOfToday, startOfToday } from "date-fns";
import { CreditNoteModalComponent } from "../credit-note-modal/credit-note-modal.component";
import { InvoiceModalComponent } from "../invoice-modal/invoice-modal.component";
import { ReceiptModalComponent } from "../receipt-modal/receipt-modal.component";
import { formatDate } from "../../company-services/list-services/list-services.component";
import { CreditNote, CreditNoteDetail } from "../../../model/credit-note";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { EmailAutocompleteDirective } from "../../employees/email-autocomplete-directive";
import { MatAutocompleteModule } from "@angular/material/autocomplete";

@Component({
  selector: "app-credit-note",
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
    EmailAutocompleteDirective,
    MatAutocompleteModule,
  ],
  templateUrl: "./credit-note.component.html",
  styleUrl: "./credit-note.component.scss",
})
export class CreditNoteComponent {
  creditNoteForm!: FormGroup;
  emailForm!: FormGroup;
  uploadProgress = 0;
  isLoading = false;
  isLoadingSendMail = false;
  displayedColumns: string[] = [
    "date",
    "creditNoteNumber",
    "reason",
    "gross",
    "vat",
    "total",
    "actions",
  ];

  alertMessage: string | null = null;
  panelOpenState = false;
  isFromCompanyDetails = false;
  isFromInvoices = false;
  isFromCreditNotes = false;
  isFromListServices = false;
  isFromInReviewServices = false;
  isFromCompanyInvoices = false;
  detailUrl = "";
  companyService?: CompanyService;
  invoiceNumber?: string = "";
  creditNoteNumber?: string = "";
  creditNotes: CreditNote[] = [];
  employeeName: string | null = null;
  employeeId: string | null = null;
  role: string | null = null;
  dialog = inject(MatDialog);
  isSidebarOpen: boolean = false;
  invoice?: InvoiceDetail;
  rateColumnX = 10;
  taxableAmountColumnX = 10;
  taxColumnX = 10;
  amountColumnX = 10;

  creditNoteFormArray(): FormArray {
    return this.creditNoteForm.get("creditNoteFormArray") as FormArray;
  }
  creditNoteSucessMessage =
    "Credit note has been successfully generated. Would you like to send it to the following email(s)?";
  creditNoteSendStatus = false;
  step: "form" | "success" = "form";
  newCreditNoteId?: number | string;
  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  isFromDashboard = false;
  invoiceItemOptions: string[] = INVOICE_ITEM_OPTIONS;

  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private router: Router,
    private authService: AuthService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;

    this.isFromCompanyDetails = history.state.isFromCompanyDetails;
    this.isFromListServices = history.state.isFromListServices;
    this.isFromInReviewServices = history.state.isFromInReviewServices;
    this.isFromCompanyInvoices = history.state.isFromCompanyInvoices;
    this.isFromInvoices = history.state.isFromInvoices;
    this.isFromCreditNotes = history.state.isFromCreditNotes;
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

    if (!this.invoice) {
      this.getInvoice();
    }
  }

  getInvoice() {
    this.isLoading = true;
    this.companyManager.fetchInvoice(this.invoiceNumber).subscribe({
      next: (invoices) => {
        this.invoice = invoices[0];
        this.isLoading = false;
        this.detailUrl = `/companies/${this.invoice?.company?.id}`;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  ngOnInit(): void {
    this.creditNoteForm = this.fb.group({
      creditNoteDate: [startOfToday(), Validators.required],
      creditNoteNumber: [this.invoiceNumber, Validators.required],
      reason: ["", Validators.required],
      isUSD: [0, Validators.required],
      creditNoteFormArray: this.fb.array([]),
    });

    this.getCreditNotes();
    this.fetchNextCreditNoteNumber();

    this.emailForm = this.fb.group({
      email: [
        this.invoice?.company?.email ?? "",
        [Validators.required, validateEmails.bind(this)],
      ],
      cc: [null],
    });
  }

  async onPreview(): Promise<void> {
    const creditNoteDetails: CreditNoteDetail[] =
      this.creditNoteForm.get("creditNoteFormArray")?.value || [];

    let updatedCreditNote: CreditNote = {
      creditNoteNumber: this.creditNoteForm?.get("creditNoteNumber")?.value,
      creditNoteDate: this.creditNoteForm
        ?.get("creditNoteDate")
        ?.value?.toISOString(),
      reason: this.creditNoteForm?.get("reason")?.value,
      items: creditNoteDetails,
      isUSD: this.creditNoteForm.get("isUSD")?.value ?? false,
      preparedByID: this.employeeId ?? "",
    };

    let pdf = await this.generateCreditNotePDF(updatedCreditNote, true);

    pdf.save(`Preview_credit_note_${updatedCreditNote.creditNoteNumber}.pdf`);
  }

  async onUpload(): Promise<void> {
    const creditNoteDetails: CreditNoteDetail[] =
      this.creditNoteForm.get("creditNoteFormArray")?.value || [];

    let updatedCreditNote: CreditNote = {
      creditNoteNumber: this.creditNoteForm?.get("creditNoteNumber")?.value,
      creditNoteDate: this.creditNoteForm
        ?.get("creditNoteDate")
        ?.value?.toISOString(),
      reason: this.creditNoteForm?.get("reason")?.value,
      items: creditNoteDetails,
      isUSD: this.creditNoteForm.get("isUSD")?.value ?? false,
      preparedByID: this.employeeId ?? "",
    };

    let pdf = await this.generateCreditNotePDF(updatedCreditNote, false);

    const pdfBlob = pdf.output("blob");
    const pdfFile = new File(
      [pdfBlob],
      `${this.invoice?.company?.name}-${updatedCreditNote.creditNoteNumber}.pdf`,
      {
        type: "application/pdf",
      },
    );
    updatedCreditNote.file = pdfFile;

    this.uploadProgress = 1;
    this.companyManager
      .addCreditNote(updatedCreditNote, this.invoice)
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
          } else if (event.type === HttpEventType.Response) {
            this.creditNotes?.push(event.body.creditNote);
            this.creditNoteForm.setControl(
              "invoicesFormArray",
              this.fb.array([]),
            );
            this.step = "success";
            // this.panelOpenState = false;
            this.newCreditNoteId = event.body.creditNote.id;
            this.fetchNextCreditNoteNumber();
            this.getCreditNotes();
          }
        },
        error: (err) => {
          this.uploadProgress = 0;
          this.alertMessage = err.message || "Upload failed. Please try again.";
        },
        complete: () => {
          this.isLoading = false;
          this.uploadProgress = 0;
          pdf.save(`Credit_note${updatedCreditNote.creditNoteNumber}.pdf`);
        },
      });
  }

  downloadFile(event: Event, creditNote: CreditNote): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager
      .fetchCreditNoteUrl(creditNote.id, this.invoice?.id)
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

  openConfirmDialog(event: Event, creditNote: CreditNote): void {
    event.stopImmediatePropagation();
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete the Credit Note ${creditNote.creditNoteNumber}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.deleteCreditNotel(creditNote);
      }
    });
  }

  deleteCreditNotel(creditNote: CreditNote): void {
    this.isLoading = true;
    this.companyManager.removeCreditNote(creditNote.id).subscribe({
      next: () => {
        this.creditNotes = this.creditNotes?.filter(
          (inv) => inv?.id !== creditNote?.id,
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

  removeFile(index: number): void {
    const creditNoteArray = this.creditNoteFormArray();
    creditNoteArray.at(index).patchValue({ file: null });
  }

  getCreditNotes() {
    this.isLoading = true;
    this.companyManager
      .fetchCreditNotes(this.invoice?.id?.toString())
      .subscribe({
        next: (creditNotes) => {
          this.creditNotes = creditNotes;
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  addInvoiceForm() {
    const creditNoteGruop = this.fb.group({
      item: ["", { validators: [Validators.required], updateOn: "change" }],
      quantity: [1, { validators: [Validators.required], updateOn: "change" }],
      rate: [0, { validators: [Validators.required], updateOn: "change" }],
      grossAmount: [
        0,
        { validators: [Validators.required], updateOn: "change" },
      ],
      vat: [0, { updateOn: "change" }],
      total: [0, { validators: [Validators.required], updateOn: "change" }],
      file: [null],
    });

    this.creditNoteFormArray().push(creditNoteGruop);

    const index = this.creditNoteFormArray().length - 1;

    creditNoteGruop
      .get("quantity")
      ?.valueChanges.subscribe(() => this.updateTotalForCreditNote(index));

    creditNoteGruop
      .get("rate")
      ?.valueChanges.subscribe(() => this.updateTotalForCreditNote(index));
    creditNoteGruop
      .get("vat")
      ?.valueChanges.subscribe(() => this.updateTotalForCreditNote(index));
  }

  removeInvoiceForm(index: number): void {
    this.creditNoteFormArray().removeAt(index);
  }

  getFileNameByIndex(index: number): string | null {
    const fileControl = this.creditNoteFormArray().at(index).get("file");
    return fileControl?.value ? fileControl.value.name : null;
  }

  updateTotalForCreditNote(index: number): void {
    const creditNote = this.creditNoteFormArray().at(index);

    const rate = Number(creditNote.get("rate")?.value) || 0;
    const vat = Number(creditNote.get("vat")?.value) || 0;
    const quantity = Number(creditNote.get("quantity")?.value) || 1; // Default to 1 if quantity is 0 or undefined

    // Calculate gross amount based on quantity (before VAT)
    let grossAmount = rate * quantity;

    // Calculate total after applying VAT
    let total =
      vat > 0 ? +(grossAmount + (grossAmount * vat) / 100) : grossAmount;

    grossAmount = Number(grossAmount.toFixed(2));
    total = Number(total.toFixed(2));

    // Update form fields
    creditNote.patchValue({ grossAmount });
    creditNote.patchValue({ total });
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
    this.step = "form";
    this.creditNoteSendStatus = false;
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
        isFromCompanyInvoices: this.isFromCompanyInvoices,
        isFromInvoices: this.isFromInvoices,
      },
    });
  }

  fetchNextCreditNoteNumber() {
    this.companyManager.fetchNextCreditNoteNumber().subscribe({
      next: (creditNoteNumber) => {
        const currentYear = new Date().getFullYear();
        this.creditNoteNumber = `AC/${currentYear}/CN/${creditNoteNumber}`;
        this.creditNoteForm.patchValue({
          creditNoteNumber: this.creditNoteNumber,
        });
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  async generateCreditNotePDF(
    creditNote: CreditNote,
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
          pdf.addImage(
            headerDataURL,
            "JPEG",
            10,
            10,
            110, // Adjusted width for logo
            headerHeight,
          );

          // Add title "TAX INVOICE" to the top right
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(14);
          const taxInvoiceText = "TAX CREDIT NOTE";
          const taxInvoiceWidth = pdf.getTextWidth(taxInvoiceText);
          const taxInvoiceX = pdfWidth - taxInvoiceWidth - 10; // Adjusting 10px margin from the right
          pdf.text(taxInvoiceText, taxInvoiceX, 21); // Position near the top-right

          pdf.setFontSize(10);
          pdf.setFont("helvetica", "normal");
          const creditNoteNumberText = `${creditNote.creditNoteNumber}`;
          const creditNoteNumberWidth = pdf.getTextWidth(creditNoteNumberText);
          const creditNoteNumberX = pdfWidth - creditNoteNumberWidth - 10;
          pdf.text(creditNoteNumberText, creditNoteNumberX, 25);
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

          const billToYPosition =
            textYPosition + companyInfo.length * lineSpacing + 10;
          pdf.setFontSize(10);

          pdf.text("To", leftMargin, billToYPosition);

          pdf.setFontSize(8);
          pdf.setTextColor(0, 0, 0);

          const maxWidth = 100; // Set your desired maximum width here

          let currentYPosition = billToYPosition + lineSpacing;
          // Wrap the company name

          const isForConsultancy = this.invoice?.isForConsultancy === 1;
          let companyName = isForConsultancy
            ? this.invoice?.consultancy?.name
            : this.invoice?.company?.name;

          let companyAddress = isForConsultancy
            ? this.invoice?.consultancy?.address
            : this.invoice?.company?.address;

          let companyTRN = isForConsultancy
            ? this.invoice?.consultancy?.trnNumber
            : this.invoice?.company?.trnNumber;

          pdf.setFont("helvetica", "bold");
          pdf.text(companyName ?? "", leftMargin, currentYPosition);

          currentYPosition += lineSpacing;
          const addressLines: string[] = pdf.splitTextToSize(
            companyAddress ?? "",
            maxWidth,
          );

          addressLines.forEach((line: string, index: number) => {
            pdf.setFont("helvetica", "normal");
            pdf.text(line, leftMargin, currentYPosition + index * lineSpacing);
          });
          currentYPosition += addressLines.length * lineSpacing;

          if (companyTRN) {
            const trnText = `TRN ${companyTRN}`;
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
              label: "Credit note Date:",
              value: formatDate(creditNote.creditNoteDate ?? ""),
            },
            {
              label: "Original Invoice No:",
              value: this.invoice?.invoiceNumber,
            },
            {
              label: "Original Invoice Date:",
              value: formatDate(this.invoice?.invoiceDate ?? ""),
            },
          ];

          invoiceDetails.forEach((detail, index) => {
            pdf.setFont("helvetica", "normal");
            pdf.text(
              detail.label,
              rightMargin,
              invoiceDetailsYPosition + index * lineSpacing,
            );
            pdf.setFont("helvetica");
            pdf.setTextColor(0, 0, 0);
            pdf.text(
              detail.value ?? "",
              rightMargin + 30,
              invoiceDetailsYPosition + index * lineSpacing,
            );
          });

          // Subject Section
          const subjectYPosition = currentYPosition + 5;
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(10);
          pdf.text(
            "Reason for issuing credit note:",
            leftMargin,
            subjectYPosition,
          );
          pdf.setFont("helvetica", "normal");
          pdf.setTextColor(0, 0, 0);
          pdf.text(
            creditNote.reason ?? "",
            leftMargin,
            subjectYPosition + lineSpacing,
          );

          let tableStartY = subjectYPosition + 10;

          let unitHeaderLabel = "(AED)";
          if (Boolean(creditNote.isUSD)) {
            unitHeaderLabel = "(USD)";
          }
          const columnWidths = [10, 40, 10, 20, 30, 20, 25, 25];

          this.drawTableHeaders(pdf, tableStartY, unitHeaderLabel);

          pdf.setFontSize(10);
          // Table Content with Serial Numbers
          pdf.setFont("helvetica", "normal");
          pdf.setTextColor(0, 0, 0);
          let currentY = tableStartY + 17;

          let invoiceTotal: number = 0;
          let taxTotal: number = 0;
          let grossTotal: number = 0;

          creditNote?.items?.forEach((item, index) => {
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
            let itemAmount = Number(Number(item.total).toFixed(2)),
              currentX = 10;
            const row = [
              (index + 1).toString(),
              item.item ?? "",
              item.quantity, // Ensures rate is rounded to two decimal places
              formatWithCommas(itemRate),
              formatWithCommas(itemGrossAmount),
              `${item.vat}%`,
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
              if (i === itemColumnIndex) {
                const lines = pdf.splitTextToSize(String(cell), maxItemWidth);
                lines.forEach((line: string, j: number) => {
                  pdf.text(line, currentX + 2, currentY + j * rowHeight);
                });
                rowHeight = Math.max(rowHeight, lines.length * 7);
              } else {
                const textWidth = pdf.getTextWidth(String(cell));
                const centeredX = currentX + (columnWidths[i] - textWidth) / 2;
                pdf.text(String(cell), centeredX, currentY);
              }
              currentX += columnWidths[i];
            });

            currentY += rowHeight;
          });

          if (Boolean(creditNote.isUSD)) {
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

          const maxWidthForRate = columnWidths[3];
          const subTotalTextWidth = pdf.getTextWidth("Sub Total:");
          const subTotalStartX =
            this.rateColumnX + (maxWidthForRate - subTotalTextWidth) / 2;

          pdf.setFont("helvetica", "normal");

          pdf.text("Sub Total:", subTotalStartX, summaryYPosition);

          const maxWidthForGross = columnWidths[4];
          const grossTotalWidth = pdf.getTextWidth(grossTotal.toString());
          const grossTotalStartX =
            this.taxableAmountColumnX +
            (maxWidthForGross - grossTotalWidth) / 2;

          pdf.text(
            String(formatWithCommas(grossTotal)),
            grossTotalStartX,
            summaryYPosition,
          );

          const maxWidthForTaxTotal = columnWidths[6];
          const taxTotalWidth = pdf.getTextWidth(taxTotal.toString());
          const taxsTotalStartX =
            this.taxColumnX + (maxWidthForTaxTotal - taxTotalWidth) / 2;

          pdf.text(
            String(formatWithCommas(taxTotal)),
            taxsTotalStartX,
            summaryYPosition,
          );

          const maxWidthForTotal = columnWidths[7];
          const totalWidth = pdf.getTextWidth(invoiceTotal.toString());
          const totalStartX =
            this.amountColumnX + (maxWidthForTotal - totalWidth) / 2;

          pdf.text(
            String(formatWithCommas(invoiceTotal)),
            totalStartX,
            summaryYPosition,
          );

          // Draw line below totals
          const lineYPosition = summaryYPosition + 5;
          pdf.setLineWidth(0.5);
          pdf.setDrawColor(128, 128, 128);
          pdf.line(10, lineYPosition, pdfWidth - 10, lineYPosition);

          let amountInWords = convertNumberToWords(
            invoiceTotal,
            Boolean(creditNote.isUSD),
          );

          let amountInWordsWithCurrency = "";
          if (Boolean(creditNote.isUSD)) {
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

          const totalXPosition = pdfWidth - 65;
          const totalAmountXPosition = totalStartX;

          pdf.text("Total Due:", totalXPosition, amountInWordsYPosition);
          pdf.text(
            `${formatWithCommas(invoiceTotal)}`,
            totalAmountXPosition,
            amountInWordsYPosition,
          );

          let taxAmountInWords = convertNumberToWords(
            taxTotal,
            Boolean(creditNote.isUSD),
          );

          let taxAmountInWordsWithCurrency = "";

          if (Boolean(creditNote.isUSD)) {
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
          if (Boolean(creditNote.isUSD)) {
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
      "       Amount",
      "Tax Rate",
      "Tax Amount",
      "Gross Amount",
    ];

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

  onSendEmail() {
    let email = this.emailForm?.value?.email?.replace(/\s/g, "");
    let cc = this.emailForm?.value?.cc?.replace(/\s/g, "");
    this.isLoadingSendMail = true;
    this.companyManager
      .sendCreditNoteToClient(email, this.newCreditNoteId ?? "", cc)
      .subscribe({
        next: () => {
          this.creditNoteSucessMessage =
            "The Credit note has been sent sucessfully";
          this.creditNoteSendStatus = true;
          this.isLoadingSendMail = false;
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
    return this.role?.toLowerCase() === "superadmin";
  }

  navigateToEditCreditNote(creditNote: CreditNote) {
    const dialogConfig: any = {
      maxWidth: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: { creditNote: creditNote, invoice: this.invoice },
    };

    const dialogRef = this.dialog.open(CreditNoteModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      this.getCreditNotes();
    });
  }

  getTotalCredits(): number | undefined {
    const totalInvoice =
      this.creditNotes?.reduce((total, creditNote) => {
        return total + Number(creditNote.total || 0);
      }, 0) || 0;

    return Number(totalInvoice.toFixed(2));
  }

  getFilteredItems(value: string | null): string[] {
    const search = (value ?? "").toString().trim().toLowerCase();
    if (!search) return this.invoiceItemOptions;
    return this.invoiceItemOptions.filter((o) =>
      o.toLowerCase().includes(search),
    );
  }

  // optional: on blur, snap "audit fees" -> "Audit Fees" to avoid case typos
  normalizeItem(index: number): void {
    const ctrl = this.creditNoteFormArray().at(index).get("item");
    const typed = (ctrl?.value ?? "").toString().trim();
    const match = this.invoiceItemOptions.find(
      (o) => o.toLowerCase() === typed.toLowerCase(),
    );
    if (match && match !== ctrl?.value) ctrl?.setValue(match);
  }
}
