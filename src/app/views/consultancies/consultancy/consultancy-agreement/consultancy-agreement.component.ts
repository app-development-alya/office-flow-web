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
  ReactiveFormsModule,
  FormGroup,
  FormBuilder,
  Validators,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import {
  MatDialogTitle,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from "@angular/material/dialog";
import { MatIcon } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatTableModule } from "@angular/material/table";
import { CompanyService } from "../../../../model/company-service";
import { ServiceDocument } from "../../../../model/service-document";
import { CompanyDocumentsComponent } from "../../../companies/company-detail/documents/company-documents/company-documents.component";
import { CompanyManager } from "../../../companies/company.manager";
import { ConsultancyService } from "../../consultancy-service";
import { ConsultanyAgreement } from "../../../../model/consultancy-agreement";
import { Consultancy } from "../../../../model/consultancy";

@Component({
  selector: "app-consultancy-agreement",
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
  ],
  templateUrl: "./consultancy-agreement.component.html",
  styleUrl: "./consultancy-agreement.component.scss",
})
export class ConsultancyAgreementComponent {
  @ViewChild("fileInput") fileInput!: ElementRef<HTMLInputElement>;
  uploadForm!: FormGroup;
  selectedFile: File | null = null;
  uploadProgress = 0;
  isLoading = false;
  isDragging = false;
  dataSource: ConsultanyAgreement[] = [];
  displayedColumns: string[] = ["description", "actions"];
  consultancy?: Consultancy;
  alertMessage: string | null = null;

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<CompanyDocumentsComponent>,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private consultancyService: ConsultancyService,
  ) {
    this.consultancy = data.consultancy;
    this.getAgreements();
  }

  ngOnInit(): void {
    this.uploadForm = this.fb.group({
      description: ["", Validators.required],
    });
  }

  onUpload(): void {
    if (this.selectedFile) {
      this.uploadProgress = 1;
      this.consultancyService
        .uploadAgreement(
          this.consultancy?.id,
          this.uploadForm.value.description,
          this.selectedFile,
        )
        .subscribe({
          next: (event) => {
            if (event.type === HttpEventType.UploadProgress && event.total) {
              this.uploadProgress = Math.round(
                (event.loaded / event.total) * 100,
              );
            } else if (event.type === HttpEventType.Response) {
              this.dataSource = [...this.dataSource, event.body];
            }
          },
          error: (err) => {
            this.uploadProgress = 0;
            this.alertMessage = "Upload failed. Please try again.";
          },
          complete: () => {
            this.isLoading = false;
            this.uploadProgress = 0;
            this.alertMessage = "Successfuly uploaded the file";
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

  downloadFile(event: Event, consultanyAgreement: ConsultanyAgreement): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.consultancyService
      .getAgreementDownloadUrl(this.consultancy?.id, consultanyAgreement.id)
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

  editFile(event: Event, consultanyAgreement: ConsultanyAgreement): void {
    event.stopImmediatePropagation();
  }

  deleteFile(event: Event, consultanyAgreement: ConsultanyAgreement): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.consultancyService.deleteAgreement(consultanyAgreement.id).subscribe({
      next: (documents) => {
        this.dataSource = this.dataSource.filter(
          (document) => document.id !== consultanyAgreement.id,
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

  getAgreements() {
    this.isLoading = true;
    this.consultancyService.getAgreements(this.consultancy?.id).subscribe({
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
}
