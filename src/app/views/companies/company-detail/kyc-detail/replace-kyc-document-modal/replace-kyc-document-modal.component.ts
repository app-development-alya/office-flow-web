import { HttpEventType } from "@angular/common/http";
import { Component, ElementRef, Inject, ViewChild } from "@angular/core";
import {
  FormGroup,
  FormBuilder,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogModule,
} from "@angular/material/dialog";
import { KYC } from "../../../../../model/kyc";
import { KYCManager } from "../kyc-manager";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatProgressBarModule } from "@angular/material/progress-bar";

@Component({
  selector: "app-replace-kyc-document-modal",
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  templateUrl: "./replace-kyc-document-modal.component.html",
  styleUrl: "./replace-kyc-document-modal.component.scss",
})
export class ReplaceKycDocumentModalComponent {
  @ViewChild("fileInput") fileInput!: ElementRef<HTMLInputElement>;
  form: FormGroup;
  selectedFile: File | null = null;
  uploadProgress = 0;
  isProcessing = false;
  isDragging = false;

  kycTypes: { name: string; type: string }[] = [
    { name: "Passport", type: "PASSPORT" },
    { name: "National ID", type: "NATIONAL_ID" },
    { name: "Driving License", type: "DRIVING_LICENSE" },
    { name: "Voter ID", type: "VOTER_ID" },

    { name: "Utility Bill", type: "UTILITY_BILL" },
    { name: "Bank Statement", type: "BANK_STATEMENT" },
    { name: "Rental Agreement", type: "RENTAL_AGREEMENT" },
    { name: "Tenancy Contract", type: "TENANCY_CONTRACT" },
    { name: "Residence Certificate", type: "RESIDENCE_CERTIFICATE" },

    { name: "Trade License", type: "TRADE_LICENSE" },
    {
      name: "Certificate of Incorporation",
      type: "CERTIFICATE_OF_INCORPORATION",
    },
    { name: "Memorandum of Association", type: "MEMORANDUM_OF_ASSOCIATION" },
    { name: "Board Resolution", type: "BOARD_RESOLUTION" },
    { name: "Shareholder Register", type: "SHAREHOLDER_REGISTER" },
    { name: "Bank Reference Letter", type: "BANK_REFERENCE_LETTER" },
    { name: "Audited Financials", type: "AUDITED_FINANCIALS" },
    { name: "Tax Return", type: "TAX_RETURN" },
    { name: "Photograph", type: "PHOTO" },
    { name: "Signature Specimen", type: "SIGNATURE" },
    { name: "Compliance Form", type: "COMPLIANCE_FORM" },
    { name: "Other", type: "OTHER" },
  ];

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<ReplaceKycDocumentModalComponent>,
    @Inject(MAT_DIALOG_DATA)
    public data: { kyc: KYC; companyId: string; isKYC: boolean },
    private kycManager: KYCManager,
  ) {
    this.form = this.fb.group({
      type: [null],
      description: [""],
      expiry: [null],
      goamlRunBy: [null],
    });
  }

  ngOnInit(): void {
    const kyc = this.data.kyc;
    const typeObj =
      this.kycTypes.find((t) => t.type === kyc.type) ||
      this.kycTypes.find((t) => t.type === "OTHER");

    this.form.patchValue({
      type: typeObj,
      description: kyc.description || "",
      expiry: kyc.expiry ? new Date(kyc.expiry) : null,
      goamlRunBy: kyc.goaml_run_by ? new Date(kyc.goaml_run_by) : null,
    });

    if (!this.data.isKYC) {
      this.form.get("type")?.clearValidators();
    } else {
      this.form.get("type")?.setValidators(Validators.required);
    }
    this.form.get("type")?.updateValueAndValidity();
  }

  onFileChange(event: any): void {
    if (event.target.files[0]) {
      this.selectedFile = event.target.files[0];
      if (
        this.form.get("description")?.value === this.data.kyc.description ||
        !this.form.get("description")?.value
      ) {
        const nameWithoutExt = this.selectedFile?.name.replace(/\.[^/.]+$/, "");
        this.form.patchValue({ description: nameWithoutExt });
      }
    }
  }

  onFileSelect(event: Event): void {
    this.fileInput.nativeElement.click();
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

  onReplace(): void {
    if (!this.selectedFile || this.form.invalid) return;

    const value = this.form.value;
    this.uploadProgress = 1;
    this.isProcessing = false;

    this.kycManager
      .replaceKYC(
        // ← You need to implement this method in KYCManager (see below)
        this.data.kyc.id,
        this.data.companyId,
        value.description,
        this.selectedFile,
        value.type?.type,
        value.expiry,
        value.goamlRunBy,
        this.data.isKYC,
      )
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
            if (this.uploadProgress >= 100) this.isProcessing = true;
          } else if (event.type === HttpEventType.Response) {
            this.dialogRef.close(true);
          }
        },
        error: () => {
          this.isProcessing = false;
          this.uploadProgress = 0;
        },
        complete: () => {
          this.isProcessing = false;
          this.uploadProgress = 0;
        },
      });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }

  getKYCTypeName(type: string): string {
    const match = this.kycTypes.find((t) => t.type === type);
    return match ? match.name : type;
  }
}
