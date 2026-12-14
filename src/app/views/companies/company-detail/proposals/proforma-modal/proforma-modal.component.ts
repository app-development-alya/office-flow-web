import { CommonModule } from "@angular/common";
import { HttpEventType } from "@angular/common/http";
import { Component, inject, Inject, Optional } from "@angular/core";
import {
  ReactiveFormsModule,
  FormGroup,
  FormArray,
  FormBuilder,
  Validators,
  FormControl,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatDatepickerModule } from "@angular/material/datepicker";
import {
  MatDialogTitle,
  MatDialogContent,
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
} from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatIcon } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule, MatSelectChange } from "@angular/material/select";
import {
  MatSlideToggleModule,
  MatSlideToggleChange,
} from "@angular/material/slide-toggle";
import { MatTableModule } from "@angular/material/table";
import { Router } from "@angular/router";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import jsPDF from "jspdf";
import { CompanyManager } from "../../../company.manager";
import { formatDate } from "../../../../company-services/list-services/list-services.component";
import { startOfToday, sub } from "date-fns";
import {
  INVOICE_ITEM_OPTIONS,
  InvoiceDetail,
} from "../../../../../model/invoice";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { EventBusService } from "../../../../../common/event-bus-service";
import { formatWithCommas } from "../../../../../common/number.format";
import { Company } from "../../../../../model/company";
import { CompanyService } from "../../../../../model/company-service";
import { Consultancy } from "../../../../../model/consultancy";
import { Proposal, ProposalItem } from "../../../../../model/proposal";
import { Service } from "../../../../../model/service";
import { AuthService } from "../../../../auth/auth.service";
import { ConsultancyService } from "../../../../consultancies/consultancy-service";
import { InvoiceModalComponent } from "../../../../invoice/invoice-modal/invoice-modal.component";
import { convertNumberToWords } from "../../../../invoice/invoice.component";

@Component({
  selector: "app-proforma-modal",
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
    MatSelectModule,
    MatAutocompleteModule,
  ],
  templateUrl: "./proforma-modal.component.html",
  styleUrl: "./proforma-modal.component.scss",
})
export class ProformaModalComponent {
  readonly dialogRef = inject(MatDialogRef<InvoiceModalComponent>);
  invoicesForm!: FormGroup;
  uploadProgress = 0;
  isLoading = false;
  isLoadingSendMail = false;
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
  proposal?: Proposal;
  employeeName: string | null = null;
  employeeId: string | null = null;
  role: string | null = null;
  dialog = inject(MatDialog);
  isProcessing = false;
  invoicesFormArray(): FormArray {
    return (
      (this.invoicesForm?.get("invoicesFormArray") as FormArray) ||
      this.fb.array([])
    );
  }
  newInvoiceId?: number | string;
  consultancies: Consultancy[] = [];

  rateColumnX = 10;
  taxableAmountColumnX = 10;
  taxColumnX = 10;
  amountColumnX = 10;
  isEdit = false;
  isFromLeads = false;
  invoiceItemOptions: string[] = INVOICE_ITEM_OPTIONS;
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

    this.isEdit = data.isEdit ?? false;
    this.proposal = data.proposal;
    this.employeeName = `${this.authService.getUser()?.firstName} ${
      this.authService.getUser()?.lastName
    }`;
    this.employeeId = `${this.authService.getUser()?.id}`;
    this.company = data.company;
    this.isFromLeads = data.isFromLeads ?? false;
  }

  ngOnInit(): void {
    this.invoicesForm = this.fb.group({
      id: [this.proposal?.id],
      invoiceDate: [
        new Date(this.proposal?.proposalDate ?? startOfToday()),
        Validators.required,
      ],
      invoiceNumber: new FormControl({
        value: this.proposal?.proposalNumber ?? "",
        disabled: true,
      }),
      subject: [this.proposal?.subject ?? "", Validators.required],
      notes: [this.proposal?.notes ?? ""],
      isUSD: [this.proposal?.isUSD ?? 0, Validators.required],
      invoicesFormArray: this.fb.array(
        this.initializeInvoiceItems(this.proposal?.items || []),
      ),
    });

    this.invoicesFormArray().controls.forEach((group, index) => {
      group
        .get("quantity")
        ?.valueChanges.subscribe(() => this.updateTotalForInvoice(index));
      group
        .get("rate")
        ?.valueChanges.subscribe(() => this.updateTotalForInvoice(index));
    });

    // this.getConsultanciesOfCompany();
    if (!this.isEdit) {
      this.fetchNextProposalNumber();
    }
  }

  initializeInvoiceItems(items: ProposalItem[]): FormGroup[] {
    return items.map((item) =>
      this.fb.group({
        id: [item.id || null],
        invoiceDetailId: [item.proposalId || null],
        item: [item.item || "", Validators.required],
        rate: [item.rate || "", Validators.required],
        quantity: [item.quantity || "", Validators.required],
        amount: [item.amount || "", Validators.required],
      }),
    );
  }

  async onPreview(): Promise<void> {
    const proposalItems: ProposalItem[] =
      this.invoicesForm.get("invoicesFormArray")?.value || [];

    let proposal: Proposal = {
      proposalNumber: this.invoicesForm?.get("invoiceNumber")?.value,
      proposalDate: this.invoicesForm?.get("invoiceDate")?.value,
      notes: this.invoicesForm?.get("notes")?.value,
      subject: this.invoicesForm?.get("subject")?.value,
      items: proposalItems,
      id: this.invoicesForm.get("id")?.value,
      isUSD: this.invoicesForm.get("isUSD")?.value ?? false,
    };
    proposal.proposalType = "Proforma";
    let pdf = await this.generateProformaInvoicePDF(proposal, true);

    pdf.save(`Preview_proposal_${proposal.proposalNumber}.pdf`);
  }

  async onUpload(): Promise<void> {
    const proposalItems: ProposalItem[] =
      this.invoicesForm.get("invoicesFormArray")?.value || [];

    let proposal: Proposal = {
      proposalNumber: this.invoicesForm?.get("invoiceNumber")?.value,
      proposalDate: this.invoicesForm?.get("invoiceDate")?.value,
      notes: this.invoicesForm?.get("notes")?.value,
      subject: this.invoicesForm?.get("subject")?.value,
      items: proposalItems,
      id: this.invoicesForm.get("id")?.value,
      isUSD: this.invoicesForm.get("isUSD")?.value ?? false,
      companyId: this.company?.id,
      proposalType: "Proforma",
    };

    let pdf = await this.generateProformaInvoicePDF(proposal, false);

    const pdfBlob = pdf.output("blob");
    const pdfFile = new File(
      [pdfBlob],
      `${this.company?.name}-${proposal.proposalNumber}.pdf`,
      {
        type: "application/pdf",
      },
    );
    proposal.file = pdfFile;

    this.uploadProgress = 1;

    if (this.isEdit) {
      this.companyManager.editProposal(proposal).subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
            if (this.uploadProgress >= 100) {
              this.isProcessing = true;
            }
          } else if (event.type === HttpEventType.Response) {
            this.invoicesForm.setControl(
              "invoicesFormArray",
              this.fb.array([]),
            );
          }
        },
        error: (err) => {
          this.isProcessing = false;
          this.uploadProgress = 0;
          this.alertMessage = err.message || "Upload failed. Please try again.";
        },
        complete: () => {
          this.isProcessing = false;
          this.uploadProgress = 0;
          // pdf.save(`Proposal_${this.company?.name}.pdf`);
          this.onCancel();
        },
      });
    } else {
      this.companyManager.addProposal(proposal, this.isFromLeads).subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
            if (this.uploadProgress >= 100) {
              this.isProcessing = true;
            }
          } else if (event.type === HttpEventType.Response) {
            this.invoicesForm.setControl(
              "invoicesFormArray",
              this.fb.array([]),
            );
          }
        },
        error: (err) => {
          this.isProcessing = false;
          this.uploadProgress = 0;
          this.alertMessage = err.message || "Upload failed. Please try again.";
        },
        complete: () => {
          this.isProcessing = false;
          this.uploadProgress = 0;
          // pdf.save(`Proposal_${this.company?.name}.pdf`);
          this.onCancel();
        },
      });
    }
    // this.companyManager.editInvoice(updatedInvoice).subscribe({
    //   next: (event) => {
    //     if (event.type === HttpEventType.UploadProgress && event.total) {
    //       this.uploadProgress = Math.round((event.loaded / event.total) * 100);
    //     } else if (event.type === HttpEventType.Response) {
    //       this.invoices?.push(event.body.invoice);
    //       this.invoicesForm.setControl("invoicesFormArray", this.fb.array([]));
    //     }
    //   },
    //   error: (err) => {
    //     this.uploadProgress = 0;
    //     this.alertMessage = err.message || "Upload failed. Please try again.";
    //   },
    //   complete: () => {
    //     this.isLoading = false;
    //     this.uploadProgress = 0;
    //     pdf.save(`Invoice_${updatedInvoice.invoiceNumber}.pdf`);
    //   },
    // });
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
      rate: [0, { validators: [Validators.required], updateOn: "change" }],
      amount: [0, { validators: [Validators.required], updateOn: "change" }],
    });

    this.invoicesFormArray().push(invoiceGroup);

    const index = this.invoicesFormArray().length - 1;

    invoiceGroup
      .get("quantity")
      ?.valueChanges.subscribe(() => this.updateTotalForInvoice(index));

    invoiceGroup
      .get("rate")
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
    const quantity = Number(invoice.get("quantity")?.value) || 1;

    let amount = rate * quantity;

    amount = Number(amount.toFixed(2));
    invoice.patchValue({ amount });
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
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

  fetchNextProposalNumber() {
    this.companyManager.fetchNextProposalNumber().subscribe({
      next: (proposalNumber) => {
        const currentYear = new Date().getFullYear();
        const lastTwoDigits = currentYear % 100;
        let currentProposalNumber = `PRI/${lastTwoDigits}/${proposalNumber}`;
        this.invoicesForm.patchValue({
          invoiceNumber: currentProposalNumber,
        });
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  async generateProformaInvoicePDF(
    proposal: Proposal,
    isPreview: boolean,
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
          const pdfWidth = pdf.internal.pageSize.getWidth();
          const pdfHeight = pdf.internal.pageSize.getHeight();
          const headerHeight = 16;

          if (isPreview) {
            pdf.setTextColor(220, 220, 220);
            pdf.setFontSize(85);
            pdf.setFont("helvetica", "bold");
            pdf.saveGraphicsState();
            pdf.text("PREVIEW", pdfWidth / 3, pdfHeight / 2, { angle: 45 });
            pdf.restoreGraphicsState();
          }

          pdf.setTextColor(0, 0, 0);

          // Header
          pdf.addImage(headerDataURL, "JPEG", 10, 10, 110, headerHeight);

          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(14);
          const titleX = pdfWidth - pdf.getTextWidth("PROFORMA INVOICE") - 10;
          pdf.text("PROFORMA INVOICE", titleX, 21);

          pdf.setFontSize(10);
          const numX =
            pdfWidth -
            pdf.getTextWidth(`${proposal.proposalNumber || ""}`) -
            10;
          pdf.text(`${proposal.proposalNumber || ""}`, numX, 25);

          // Company Info
          const companyInfo = [
            "Office No. 1802, Silver Tower",
            "Marasi Drive, Business Bay",
            "Dubai, United Arab Emirates",
            "P.O Box: 19389",
            "newbiz@alyaauditors.com",
          ];
          let y = 5 + headerHeight + 12;
          pdf.setFontSize(8);
          companyInfo.forEach((line) => {
            pdf.text(line, 10, y);
            y += 4;
          });

          // Bill To
          const billToY = y + 8;
          pdf.setFontSize(10);
          pdf.text("Bill To", 10, billToY);

          let currentY = billToY + 5;
          const isForConsultancy =
            this.invoicesForm.get("isForConsultancy")?.value;
          const selectedConsultancy =
            this.invoicesForm.get("consultancy")?.value;

          const companyName = isForConsultancy
            ? selectedConsultancy?.name
            : this.company?.name;
          const companyAddress = isForConsultancy
            ? selectedConsultancy?.address
            : this.company?.address;

          pdf.setFont("helvetica", "bold");
          pdf.text(companyName || "", 10, currentY);
          currentY += 5;

          pdf.setFont("helvetica", "normal");
          const addressLines = pdf.splitTextToSize(companyAddress || "", 100);
          addressLines.forEach((line: string) => {
            pdf.text(line, 10, currentY);
            currentY += 4;
          });

          // Invoice Details Right Side
          const rightMargin = pdfWidth - 60;
          const details = [
            {
              label: "Invoice Date:",
              value: formatDate(proposal.proposalDate ?? ""),
            },
          ];
          let detailY = billToY;
          details.forEach((d) => {
            pdf.text(d.label, rightMargin, detailY);
            pdf.text(d.value, rightMargin + 22, detailY);
            detailY += 5;
          });

          const subjectYPosition =
            detailY > currentY ? detailY + 5 : currentY + 5;
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(10);
          pdf.text("Subject:", 10, subjectYPosition);
          pdf.setFont("helvetica", "normal");
          pdf.setTextColor(0, 0, 0);

          const maxTextWidthForSubject =
            pdf.internal.pageSize.getWidth() - 10 - 20;
          const subjectText = proposal.subject ?? "";
          const subjectLines = pdf.splitTextToSize(
            subjectText,
            maxTextWidthForSubject,
          );

          pdf.text(subjectLines, 10, subjectYPosition + 4);
          let tableStartY = subjectYPosition + 5 + subjectLines.length * 4;

          // ==================== TABLE ====================
          const unitHeaderLabel = Boolean(proposal.isUSD) ? "(USD)" : "(AED)";
          const columnWidths = [12, 85, 20, 35, 38];

          this.drawTableHeaders(pdf, tableStartY, unitHeaderLabel);

          pdf.setFontSize(10);
          pdf.setTextColor(0, 0, 0);
          pdf.setFont("helvetica", "normal");
          let currentYTable = tableStartY + 17;

          let invoiceTotal = 0;

          proposal?.items?.forEach((item, index) => {
            const qty = Number(item.quantity) || 1;
            const rate = Number(item.rate) || 0;
            const amount = Number(item.amount) || 0;

            invoiceTotal += amount;

            const row = [
              (index + 1).toString(),
              item.item ?? "",
              qty.toString(),
              formatWithCommas(rate),
              formatWithCommas(amount),
            ];

            const maxDescWidth = columnWidths[1] - 8;
            const descLines = pdf.splitTextToSize(row[1], maxDescWidth);
            const rowHeight = Math.max(8, descLines.length * 6);

            if (currentYTable + rowHeight > pdfHeight - 50) {
              pdf.addPage();
              tableStartY = 20;
              this.drawTableHeaders(pdf, 20, unitHeaderLabel);
              currentYTable = tableStartY + 17;
              pdf.setTextColor(0, 0, 0);
            }

            let x = 10;
            row.forEach((cell, i) => {
              if (i === 1) {
                descLines.forEach((line: string, j: number) => {
                  pdf.text(line, x + 2, currentYTable + j * 6);
                });
              } else {
                const textWidth = pdf.getTextWidth(String(cell));
                const rightX = x + columnWidths[i] - textWidth - 2;
                pdf.text(String(cell), rightX, currentYTable);
              }
              x += columnWidths[i];
            });

            currentYTable += rowHeight;
          });

          // ==================== SUMMARY SECTION ====================
          if (currentYTable + 75 > pdfHeight - 25) {
            pdf.addPage();
            currentYTable = 25;
          }

          let summaryY = currentYTable + 4;
          pdf.setLineWidth(0.5);
          pdf.setDrawColor(128, 128, 128);
          pdf.line(10, summaryY - 5, pdfWidth - 10, summaryY - 4);

          const amountColumnX = this.taxableAmountColumnX || 162;

          pdf.setFont("helvetica", "normal");
          pdf.text("Total:", amountColumnX - 30, summaryY + 4);

          pdf.setFont("helvetica", "bold");
          const totalStr = formatWithCommas(invoiceTotal.toFixed(2));
          const totalWidth = pdf.getTextWidth(totalStr);
          pdf.text(totalStr, amountColumnX + 36 - totalWidth, summaryY + 4);

          summaryY += 15;
          const amountInWords = convertNumberToWords(
            invoiceTotal,
            Boolean(proposal.isUSD),
          );
          const currency = Boolean(proposal.isUSD) ? "USD" : "AED";
          pdf.text(`Total Amount: ${currency} ${amountInWords}`, 10, summaryY, {
            maxWidth: 135,
          });

          let bottomY = summaryY + 4;

          if (Boolean(proposal.isUSD)) {
            const aedY = bottomY;
            const invoiceTotalInAED = Number(
              (invoiceTotal * 3.6725).toFixed(2),
            );
            pdf.text(
              `Total Amount in AED: ${formatWithCommas(invoiceTotalInAED)}`,
              10,
              aedY,
            );
            pdf.text("1 USD = 3.6725 AED", 10, aedY + 6);
            bottomY = aedY + 15;
          }

          // ==================== NOTES SECTION (completely hidden if empty) ====================
          let bottomYAfterNotes = bottomY;

          if (proposal.notes && proposal.notes.trim() !== "") {
            const remarkLines = pdf.splitTextToSize(proposal.notes, 180);
            const notesHeight = 10 + remarkLines.length * 5.5;

            if (bottomY + notesHeight > pdfHeight - 25) {
              pdf.addPage();
              bottomY = 25;
            }

            const notesY = bottomY + 4; // ← reduced gap
            pdf.setFont("helvetica", "bold");
            pdf.text("Notes:", 10, notesY);
            pdf.setFont("helvetica", "normal");
            pdf.text(remarkLines, 10, notesY + 5);

            bottomYAfterNotes = notesY + 5 + remarkLines.length * 5.5 + 3; // ← tightened
          }

          // ==================== BANK + SIGNATURE + PREPARED BY + DECLARATION ====================
          let footerY = bottomYAfterNotes;

          if (footerY + 58 > pdfHeight - 20) {
            pdf.addPage();
            footerY = 25;
          }

          pdf.setFont("helvetica", "normal");

          const keys = [
            "Account holder:",
            "A/c No:",
            "Bank Name:",
            "Swift Code:",
            "IBAN:",
          ];

          const values = [
            "ALYA NEXUS AUDITING LLC",
            "1015951721801",
            "Emirates NBD",
            "EBILAEADXXX",
            "AE180260001015951721801",
          ];

          const accountInfoX = 10;
          let accountInfoY = footerY + 3; // ← tighter

          for (let i = 0; i < keys.length; i++) {
            pdf.text(keys[i], accountInfoX, accountInfoY);
            pdf.text(values[i], accountInfoX + 40, accountInfoY);
            accountInfoY += 4.5;
          }

          // Signature image
          const signatureLogoX = accountInfoX + 130;
          const signatureLogoY = footerY + 2; // ← tighter
          pdf.addImage(
            sealDataURL,
            "JPEG",
            signatureLogoX,
            signatureLogoY,
            50,
            44,
          );

          // Authorized Signature text
          const textBelowImageY = signatureLogoY + 44 + 5;
          pdf.setFont("helvetica", "bold");
          pdf.text("Bibin Jose FCA", signatureLogoX, textBelowImageY);
          pdf.setFont("helvetica", "normal");
          pdf.text("Authorized Signature", signatureLogoX, textBelowImageY + 5);
          pdf.setTextColor(0, 0, 0);

          // Prepared By
          const preparedByY = accountInfoY + 6;
          pdf.setFont("helvetica", "bold");
          pdf.text("Prepared By:", accountInfoX, preparedByY);
          pdf.setFont("helvetica", "normal");
          pdf.text(this.employeeName ?? "", accountInfoX, preparedByY + 5);

          // Declaration
          let declarationY = Math.max(textBelowImageY + 16, preparedByY + 12);

          if (declarationY + 28 > pdfHeight - 20) {
            pdf.addPage();
            declarationY = 25;
          }

          pdf.setFont("helvetica", "bold");
          pdf.text("Declaration:", accountInfoX, declarationY);

          const declarationText =
            "We declare that this is a proforma invoice only and company cannot claim any VAT or other charges on the basis of this document.";
          pdf.setFont("helvetica", "normal");
          pdf.text(declarationText, accountInfoX, declarationY + 5, {
            maxWidth: 180,
          });

          this.addPageNumbers(pdf);
          resolve(pdf);
        };

        img.onerror = (error) => reject("Error loading header image: " + error);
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
    const headers = ["#", "Item & Description", "Qty", "Rate", "Amount"];
    //Remove this after getting the TRN Number
    let unitHeaderLabelForAmount = unitHeaderLabel;
    const unitHeaders = ["", "", "", unitHeaderLabel, unitHeaderLabelForAmount];

    const columnWidths = [12, 85, 20, 35, 38];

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
        const startX = currentX + maxWidth - textWidth - 2;
        pdf.text(header, startX, tableStartY + 5);

        if (index === 3) {
          this.rateColumnX = currentX;
        }
        if (index === 4) {
          this.taxableAmountColumnX = currentX;
        }
      }

      currentX += columnWidths[index];
    });

    currentX = 10;

    pdf.setFontSize(8);

    unitHeaders.forEach((header, index) => {
      const maxWidth = columnWidths[index]; // Width of the current column
      const textWidth = pdf.getTextWidth(header); // Calculate text width
      const startX = currentX + maxWidth - textWidth - 2; // Center the text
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

  closeAlert() {
    this.alertMessage = null;
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "superadmin"
    );
  }

  // getConsultanciesOfCompany() {
  //   this.consultancyService
  //     .getConsultanciesOfCompany(this.company?.id ?? "")
  //     .subscribe({
  //       next: (consultancies) => {
  //         this.consultancies = consultancies;
  //         if (consultancies.length > 0) {
  //           let selectedConsultancy = this.consultancies.find(
  //             (consultancy) => consultancy.id === this.proposal?.consultancyId,
  //           );

  //           this.invoicesForm.patchValue({
  //             consultancy: selectedConsultancy,
  //           });
  //           this.invoicesForm.patchValue({
  //             trnNumber: selectedConsultancy?.trnNumber,
  //           });
  //         }
  //       },
  //     });
  // }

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

  normalizeItem(index: number): void {
    const ctrl = this.invoicesFormArray().at(index).get("item");
    const typed = (ctrl?.value ?? "").toString().trim();
    const match = this.invoiceItemOptions.find(
      (o) => o.toLowerCase() === typed.toLowerCase(),
    );
    if (match && match !== ctrl?.value) ctrl?.setValue(match);
  }
}
