import { CommonModule } from "@angular/common";
import { HttpEventType } from "@angular/common/http";
import {
  Component,
  ElementRef,
  Inject,
  Optional,
  ViewChild,
} from "@angular/core";
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import {
  MAT_DIALOG_DATA,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatIcon } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatTableModule } from "@angular/material/table";
import { CompanyService } from "../../../../../app/model/company-service";
import { ServiceDocument } from "../../../../../app/model/service-document";
import { CompanyDocumentsComponent } from "../../company-detail/documents/company-documents/company-documents.component";
import { CompanyManager } from "../../company.manager";
import { MatTooltipModule } from "@angular/material/tooltip";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Company } from "../../../../../app/model/company";

@Component({
  selector: "app-service-reports",
  standalone: true,
  imports: [
    MatDialogTitle,
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatProgressBarModule,
    CommonModule,
    MatIcon,
    MatTableModule,
    MatTooltipModule,
    NgbAlertModule,
  ],
  templateUrl: "./service-reports.component.html",
  styleUrl: "./service-reports.component.scss",
})
export class ServiceReportsComponent {
  @ViewChild("fileInput") fileInput!: ElementRef<HTMLInputElement>;
  uploadForm!: FormGroup;
  selectedFile: File | null = null;
  uploadProgress = 0;
  isLoading = false;
  isDragging = false;
  dataSource: ServiceDocument[] = [];
  displayedColumns: string[] = ["description", "date", "actions"];
  companyService?: CompanyService;
  alertMessage: string | null = null;
  step: "list" | "emailForm" = "list"; // current view
  emailForm: FormGroup;
  isSendingEmail = false;
  selectedDocument?: ServiceDocument;
  company?: Company;
  isProcessing = false;
  alertType = "success";
  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<CompanyDocumentsComponent>,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private companyManager: CompanyManager,
  ) {
    this.companyService = data.companyService;
    this.company = data.company ?? this.companyService?.company;
    this.getReports();
    this.emailForm = this.fb.group({
      email: [
        this.company?.email,
        [Validators.required, this.emailListValidator],
      ],
      cc: ["", this.emailListValidator],
    });
  }

  ngOnInit(): void {
    this.uploadForm = this.fb.group({
      description: ["", Validators.required],
    });
  }

  onUpload(): void {
    if (this.selectedFile) {
      this.uploadProgress = 1;
      this.isProcessing = false;
      this.companyManager
        .uploadReport(
          this.companyService?.companyId,
          this.companyService?.id,
          this.uploadForm.value.description,
          this.selectedFile,
        )
        .subscribe({
          next: (event) => {
            if (event.type === HttpEventType.UploadProgress && event.total) {
              this.uploadProgress = Math.round(
                (event.loaded / event.total) * 100,
              );
              if (this.uploadProgress >= 100) {
                this.isProcessing = true;
              }
            } else if (event.type === HttpEventType.Response) {
              this.dataSource = [...this.dataSource, event.body];
            }
          },
          error: (err) => {
            this.isProcessing = false;
            this.uploadProgress = 0;
            this.showAlert("Upload failed. Please try again.", "danger");
          },
          complete: () => {
            this.isProcessing = false;
            this.uploadProgress = 0;
            this.showAlert("Successfuly uploaded the file.");
            this.selectedFile = null;
            this.uploadForm.get("description")?.reset();
            this.uploadForm.get("description")?.setErrors(null);
            this.uploadForm.get("description")?.markAsPristine();
            this.uploadForm.get("description")?.markAsUntouched();
          },
        });
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  downloadFile(event: Event, serviceDocument: ServiceDocument): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager
      .getReportDownloadUrlForService(
        this.companyService?.companyId,
        this.companyService?.id,
        serviceDocument.id,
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

  editFile(event: Event, serviceDocument: ServiceDocument): void {
    event.stopImmediatePropagation();
  }

  deleteFile(event: Event, serviceDocument: ServiceDocument): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager.deleteReport(serviceDocument.id).subscribe({
      next: (documents) => {
        this.dataSource = this.dataSource.filter(
          (document) => document.id !== serviceDocument.id,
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

  getReports() {
    this.isLoading = true;
    this.companyManager.getReports(this.companyService?.id).subscribe({
      next: (documents) => {
        this.dataSource = documents;
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  onFileSelect(event: Event): void {
    this.fileInput.nativeElement.click();
  }

  onFileChange(event: any): void {
    if (event.target.files[0]) {
      this.selectedFile = event.target.files[0];
      const fileNameWithoutExt = this.selectedFile?.name?.replace(
        /\.[^/.]+$/,
        "",
      );
      this.uploadForm.patchValue({
        description: fileNameWithoutExt,
      });
    }
  }

  removeFile(): void {
    this.selectedFile = null;
    this.uploadForm.patchValue({
      description: "",
    });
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

  emailListValidator(control: AbstractControl) {
    if (!control.value) return null;
    const emails = control.value.split(",").map((e: string) => e.trim());
    const valid = emails.every((e: string) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e),
    );
    return valid ? null : { invalidEmails: true };
  }

  openEmailForm(event: Event, serviceDocument: ServiceDocument) {
    event.stopImmediatePropagation();
    this.selectedDocument = serviceDocument;
    this.step = "emailForm";
  }

  /** Downloads the report so it can be attached to the email */
  private fetchReportFile(
    serviceDocument: ServiceDocument,
    onComplete: (file: File) => void,
  ): void {
    this.isLoading = true;
    this.companyManager
      .getReportDownloadUrlForService(
        this.companyService?.companyId,
        this.companyService?.id,
        serviceDocument.id,
      )
      .subscribe({
        next: ({ url }) => {
          fetch(url)
            .then((res) => res.blob())
            .then((blob) => {
              this.isLoading = false;
              onComplete(
                new File([blob], `${serviceDocument.description}.pdf`, {
                  type: blob.type || "application/pdf",
                }),
              );
            })
            .catch((err) => {
              console.error(err);
              this.alertMessage = "Error downloading the report";
              this.isLoading = false;
            });
        },
        error: (err) => {
          console.error(err);
          this.alertMessage = "Error fetching report URL";
          this.isLoading = false;
        },
      });
  }

  sendReportByEmail(): void {
    if (!this.selectedDocument) return;

    this.fetchReportFile(this.selectedDocument, (file) => {
      const email = this.emailForm.get("email")?.value;
      const cc = this.emailForm.get("cc")?.value;

      this.companyManager
        .sendReportByEmail(this.selectedDocument!.id, email, cc, file)
        .subscribe({
          next: (event) => {
            if (event.type === HttpEventType.UploadProgress && event.total) {
              this.uploadProgress = Math.round(
                (event.loaded / event.total) * 100,
              );
            } else if (event.type === HttpEventType.Response) {
              this.step = "list";
              this.alertMessage = "File sent successfully!";
            }
          },
          error: (err) => {
            console.error(err);
            this.alertMessage = "Failed to send file.";
          },
          complete: () => {
            this.uploadProgress = 0;
          },
        });
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  showAlert(message: string, type: string = "success", autoDismiss = true) {
    this.alertMessage = message;
    this.alertType = type;

    if (autoDismiss) {
      setTimeout(() => {
        this.closeAlert();
      }, 3000); // 3 seconds
    }
  }
}
