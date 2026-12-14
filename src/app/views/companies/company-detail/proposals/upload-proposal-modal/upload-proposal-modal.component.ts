import { CommonModule } from "@angular/common";
import { HttpEventType } from "@angular/common/http";
import {
  Component,
  ElementRef,
  inject,
  Inject,
  Optional,
  ViewChild,
} from "@angular/core";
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
import {
  MatDialogTitle,
  MatDialogContent,
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatIcon } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatTableModule } from "@angular/material/table";
import { Router } from "@angular/router";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Company } from "../../../../../../app/model/company";
import { Lead } from "../../../../../../app/model/lead";
import { Proposal, ProposalItem } from "../../../../../../app/model/proposal";
import { Service } from "../../../../../../app/model/service";
import { AuthService } from "../../../../../../app/views/auth/auth.service";
import { CompanyManager } from "../../../company.manager";
import { GenerateProposalComponent } from "../generate-proposal/generate-proposal.component";

@Component({
  selector: "app-upload-proposal-modal",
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
  ],
  templateUrl: "./upload-proposal-modal.component.html",
  styleUrl: "./upload-proposal-modal.component.scss",
})
export class UploadProposalModalComponent {
  readonly dialogRef = inject(MatDialogRef<GenerateProposalComponent>);
  @ViewChild("fileInput") fileInput!: ElementRef<HTMLInputElement>;
  proposalForm!: FormGroup;
  emailForm!: FormGroup;
  uploadProgress = 0;
  isLoading = false;
  isLoadingSendMail = false;

  companyServiceId?: string;
  service?: Service;
  company?: Company | Lead;
  alertMessage: string | null = null;
  panelOpenState = false;
  isFromCompanyDetails = false;
  isFromInvoice = false;
  isFromListServices = false;
  detailUrl = "";

  proposal?: Proposal;
  role: string | null = null;
  dialog = inject(MatDialog);
  isEdit = false;
  proposalNumber?: string | number;
  isFromLeads = false;
  selectedFile: File | null = null;
  isDragging = false;
  emirates: string[] = ["DXB", "AUH", "SHJ", "AJM", "UAQ", "RAK", "FUJ"];
  proposalTypes: string[] = [
    "Auditing",
    "Accounting",
    "Proforma",
    "Corporate Tax Registration",
    "Corporate Tax Filing",
    "VAT Registration",
    "VAT Filing",
    "Accounts Review",
    "Transfer Pricing",
    "TRC",
    "Business Setup",
    "Liquidation",
    "UBO",
    "Assurance Engagement",
    "Other",
  ];
  isProcessing = false;

  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private router: Router,
    private authService: AuthService,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
  ) {
    this.isEdit = data.isEdit ?? false;
    this.proposal = data.proposal;
    this.role = this.authService.getUser()?.role?.toLowerCase() || "";
    this.company = data.company;
    this.isFromLeads = data.isFromLeads ?? false;
  }

  ngOnInit(): void {
    let proposalDate =
      this.isEdit && this.proposal?.proposalDate
        ? new Date(this.proposal.proposalDate)
        : new Date();

    this.proposalForm = this.fb.group({
      id: [this.isEdit ? this.proposal?.id : ""],

      emirate: new FormControl({
        value: this.isEdit ? this.proposal?.emirate : this.emirates[0],
        disabled: this.isEdit ? true : false,
      }),

      proposalDate: [proposalDate, Validators.required],

      proposalNumber: new FormControl({
        value: this.isEdit ? this.proposal?.proposalNumber : "",
        disabled: true,
      }),

      proposalType: new FormControl({
        value: this.isEdit ? (this.proposal?.proposalType ?? "Auditing") : null,
        disabled: this.isEdit ? true : false,
      }),

      paymentTerms: [
        this.isEdit
          ? this.proposal?.paymentTerms
          : this.getDefaultPaymentTerms(),
        Validators.required,
      ],
      isUSD: [this.isEdit ? (this.proposal?.isUSD ?? false) : false],
      isVatIncluded: [
        this.isEdit ? (this.proposal?.isVatIncluded ?? false) : false,
      ],

      proposalFormArray: this.fb.array(
        this.initializeProposalItems(this.proposal?.items || []),
      ),
    });

    if (!this.isEdit) {
      this.fetchNextProposalNumber();
    }
  }

  onEmirateChange(value: string) {
    const currentYear = new Date().getFullYear();
    const lastTwoDigits = currentYear % 100;
    let currentProposalNumber = `${value}/${lastTwoDigits}/${this.proposalNumber}`;
    this.proposalForm.patchValue({
      proposalNumber: currentProposalNumber,
    });
  }

  fetchNextProposalNumber() {
    this.companyManager.fetchNextProposalNumber().subscribe({
      next: (proposalNumber) => {
        this.proposalNumber = proposalNumber;
        const currentYear = new Date().getFullYear();
        const lastTwoDigits = currentYear % 100;
        let emirate = this.proposalForm?.get("emirate")?.value;
        let currentProposalNumber = `${emirate}/${lastTwoDigits}/${proposalNumber}`;
        this.proposalForm.patchValue({
          proposalNumber: currentProposalNumber,
        });
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  onUpload(): void {
    if (!this.selectedFile) {
      this.alertMessage = "Please select a file to upload.";
      return;
    }

    const proposalItems: ProposalItem[] = this.proposalFormArray().value;

    let proposal: Proposal = {
      id: this.isEdit ? this.proposal?.id : undefined,
      emirate: this.proposalForm.get("emirate")?.value,
      proposalDate: this.proposalForm.get("proposalDate")?.value,
      proposalNumber: this.proposalForm.get("proposalNumber")?.value,
      proposalType: this.proposalForm.get("proposalType")?.value,

      // Added fields
      paymentTerms: this.proposalForm.get("paymentTerms")?.value,
      isUSD: this.proposalForm.get("isUSD")?.value ?? false,
      isVatIncluded: this.proposalForm.get("isVatIncluded")?.value ?? false,
      items: proposalItems,

      companyId: this.company?.id,
      file: this.selectedFile,
    };

    this.uploadProgress = 1;
    this.isProcessing = false;

    if (this.isEdit) {
      this.companyManager.reuploadProposal(proposal).subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
            if (this.uploadProgress >= 100) {
              this.isProcessing = true;
            }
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
          this.onCancel();
        },
      });
    } else {
      this.companyManager.uploadProposal(proposal, this.isFromLeads).subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
            if (this.uploadProgress >= 100) {
              this.isProcessing = true;
            }
          }
        },
        error: (err) => {
          this.isProcessing = false;
          this.uploadProgress = 0;
          this.isLoading = false;
          this.alertMessage = err.message || "Upload failed. Please try again.";
        },
        complete: () => {
          this.isProcessing = false;
          this.isLoading = false;
          this.uploadProgress = 0;
          this.onCancel();
        },
      });
    }
  }

  onCancel() {
    this.dialogRef.close();
  }

  closeAlert() {
    this.alertMessage = null;
  }

  onFileSelect(event: Event): void {
    this.fileInput.nativeElement.click();
  }

  onFileChange(event: any): void {
    this.selectedFile = event.target.files[0];
  }

  removeFile(): void {
    this.selectedFile = null;
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.onFileChange({ target: { files } });
    }
  }

  // Helper functions for template
  getFileType() {
    return this.selectedFile?.name?.split(".").pop()?.toUpperCase();
  }

  getFileSize() {
    let bytes = this.selectedFile?.size ?? 0;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    if (bytes === 0) return "0 Byte";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(1) + " " + sizes[i];
  }
  // Form Array Getter
  proposalFormArray(): FormArray {
    return this.proposalForm.get("proposalFormArray") as FormArray;
  }

  // Initialize fees (for edit mode)
  initializeProposalItems(items: ProposalItem[]): FormGroup[] {
    return items.map((item) =>
      this.fb.group({
        item: [item.item || "", Validators.required],
        amount: [item.amount || "", Validators.required],
      }),
    );
  }

  // Add new fee row
  addProposalForm() {
    this.proposalFormArray().push(
      this.fb.group({
        item: ["", Validators.required],
        amount: [null, Validators.required],
      }),
    );
  }

  // Remove fee row
  removeProposalForm(index: number): void {
    this.proposalFormArray().removeAt(index);
  }

  // Default payment terms (exactly like your generate component)
  private getDefaultPaymentTerms(): string {
    const type = (
      this.proposalForm?.get("proposalType")?.value || "Auditing"
    ).toLowerCase();

    if (type === "accounting") {
      return `Payment terms will be as follows: 100% of the monthly accounting fees must be paid at the commencement of the engagement. Any out-of-pocket expenses, including overseas travel or Arabic translation charges, if applicable, will be charged separately. Local conveyance is excluded from these charges, and all additional expenses will be communicated to you in advance wherever possible.`;
    } else if (type === "auditing") {
      return `Payment terms will be as follows: 50% of the fees should be paid at the time of commencement of the work and the balance 50% on delivery of the draft report. Any charges for Corporate Tax registration and CT return filing, if applicable, shall be payable in full upon completion of the work. All out-of-pocket expenses like overseas traveling, Arabic translation charges, etc., if any, will be charged to you separately (this will not include local conveyance and will be informed to you in advance wherever possible).`;
    } else if (type === "liquidation") {
      return (
        "50% of the above fees are payable in advance (non-refundable) upon signing the proposal and balance fees to be paid upon the submission of the 1st draft deliverables." +
        "Our terms of business require the settlement of our fee note upon the issue. " +
        "Our fees are payable upon issuance of our invoice or fee note." +
        "In the event of termination of the mandate for any reason whatsoever, we are entitled to receive fees and expenses incurred till the date of termination."
      );
    }
    return `Payment terms will be as follows: 100% of the monthly accounting fees must be paid at the commencement of the engagement.`;
  }

  onProposalTypeChange(type: string) {
    const defaultValues = {
      paymentTerms: this.getDefaultPaymentTerms(),
    };

    const alwaysRequiredFields = ["emirate", "proposalDate", "proposalNumber"];

    const proposalItemsArray = this.proposalForm.get(
      "proposalFormArray",
    ) as FormArray;
    proposalItemsArray.clear();
    const proposalItems = this.isEdit ? this.proposal?.items || [] : [];
    this.initializeProposalItems(proposalItems).forEach((ctrl) =>
      proposalItemsArray.push(ctrl),
    );

    if (type.toLowerCase() === "accounting") {
      Object.keys(defaultValues).forEach((field) => {
        const control = this.proposalForm.get(field);
        if (control) {
          control?.clearValidators();
          control.setValue(null);
          control?.updateValueAndValidity();
        }
      });

      this.proposalForm.patchValue({
        paymentTerms: this.getDefaultPaymentTerms(),
      });
    } else {
      const patchData = this.isEdit
        ? {
            paymentTerms: this.proposal?.paymentTerms || "",
          }
        : defaultValues;
      Object.keys(defaultValues).forEach((field) => {
        const control = this.proposalForm.get(field);
        if (control) {
          control.setValidators(Validators.required);
          control?.updateValueAndValidity();
        }
      });
      this.proposalForm.patchValue(patchData);
    }
    alwaysRequiredFields.forEach((field) => {
      const control = this.proposalForm.get(field);
      if (control) {
        if (field === "emirate") {
          control.setValue(
            this.isEdit ? this.proposal?.emirate : this.emirates[0],
          );
          this.isEdit ? control.disable() : control.enable();
        }
        if (field === "proposalDate")
          control.setValue(
            this.isEdit && this.proposal?.proposalDate
              ? new Date(this.proposal.proposalDate)
              : new Date(),
          );
        if (field === "proposalNumber")
          control.setValue(
            this.isEdit
              ? this.proposal?.proposalNumber
              : this.fetchNextProposalNumber(),
          );
      }
      control?.updateValueAndValidity();
    });
  }
}
export function formatProposalDate(date: Date | null): string {
  if (!date) return "";

  const options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  const formattedDate = new Intl.DateTimeFormat("en-GB", options).format(date);

  // Add ordinal suffix (st, nd, rd, th)
  const day = date.getDate();
  const suffix =
    day % 10 === 1 && day !== 11
      ? "st"
      : day % 10 === 2 && day !== 12
        ? "nd"
        : day % 10 === 3 && day !== 13
          ? "rd"
          : "th";

  return formattedDate.replace(/\d+/, `${day}${suffix}`);
}
