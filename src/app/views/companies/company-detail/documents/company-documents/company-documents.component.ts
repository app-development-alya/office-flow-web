import {
  Component,
  ElementRef,
  inject,
  Inject,
  Optional,
  ViewChild,
} from "@angular/core";
import {
  MatDialog,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import { MAT_DIALOG_DATA } from "@angular/material/dialog";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { CommonModule } from "@angular/common";
import { ServiceDocument } from "../../../../../model/service-document";
import { MatIcon } from "@angular/material/icon";
import { MatTableModule } from "@angular/material/table";
import { CompanyService } from "../../../../../model/company-service";
import { CompanyManager } from "../../../company.manager";
import { HttpEventType } from "@angular/common/http";
import { ConfirmDialogComponent } from "../../../../../../app/views/confirm-dialog/confirm-dialog.component";

@Component({
  selector: "app-company-documents",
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
  templateUrl: "./company-documents.component.html",
  styleUrl: "./company-documents.component.scss",
})
export class CompanyDocumentsComponent {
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
  dialog = inject(MatDialog);
  isProcessing = false;
  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<CompanyDocumentsComponent>,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private companyManager: CompanyManager,
  ) {
    this.companyService = data.companyService;
    this.getDocuments();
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
        .upload(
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
            this.uploadProgress = 0;
            this.isProcessing = false;
            this.alertMessage = "Upload failed. Please try again.";
          },
          complete: () => {
            this.isProcessing = false;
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

  downloadFile(event: Event, serviceDocument: ServiceDocument): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager
      .getFileDownloadUrlForService(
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

  showDeleteConfirmation(event: Event, serviceDocument: ServiceDocument) {
    event.stopImmediatePropagation();

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete ${serviceDocument.description}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.deleteFile(serviceDocument);
      }
    });
  }

  deleteFile(serviceDocument: ServiceDocument): void {
    this.isLoading = true;
    this.companyManager.deleteDocument(serviceDocument.id).subscribe({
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

  getDocuments() {
    this.isLoading = true;
    this.companyManager.getDocuments(this.companyService?.id).subscribe({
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
