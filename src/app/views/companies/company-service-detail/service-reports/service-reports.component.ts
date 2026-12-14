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
import { degrees, PDFDocument, rgb, StandardFonts } from "pdf-lib";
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

  passkeyVisibility: { [id: string]: boolean } = {};

  // Toggle function
  togglePasskey(id: string) {
    this.passkeyVisibility[id] = !this.passkeyVisibility[id];
  }

  // Helper to check visibility
  isPasskeyVisible(id: string) {
    return this.passkeyVisibility[id] || false;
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

  generateQRCode(event: Event, serviceDocument: ServiceDocument): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager
      .getQRCode(
        this.companyService?.companyId,
        this.companyService?.id,
        serviceDocument.id,
      )
      .subscribe({
        next: (url) => {
          this.isLoading = false;
          this.downloadFileFromBase64(
            url.qrCodeBase64,
            serviceDocument.description + "-qr-code-.png",
          );
          this.getReports();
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

  async downloadFileFromBase64(
    base64Data?: string,
    fileName: string = "qr-code.png",
  ) {
    if (!base64Data) {
      return;
    }

    try {
      // Create a canvas to manipulate the image
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Canvas context not available");
      }

      // Load the QR code image from base64
      const qrImage = new Image();
      qrImage.src = base64Data;
      await new Promise((resolve) => {
        qrImage.onload = resolve;
      });

      // Set canvas size to match QR code image
      canvas.width = qrImage.width;
      canvas.height = qrImage.height;

      // Draw the QR code on the canvas
      ctx.drawImage(qrImage, 0, 0);

      // Load the logo image
      const logoUrl = "assets/images/logo.png";
      const logoImage = new Image();
      logoImage.src = logoUrl;
      await new Promise((resolve, reject) => {
        logoImage.onload = resolve;
        logoImage.onerror = reject;
      });

      // Calculate logo size (e.g., 15% of QR code width) and position
      const logoSize = Math.round(canvas.width * 0.15); // Adjust size as needed
      const logoX = (canvas.width - logoSize) / 2;
      const logoY = (canvas.height - logoSize) / 2;

      // Draw the logo on the canvas
      ctx.drawImage(logoImage, logoX, logoY, logoSize, logoSize);

      // Convert canvas to a Blob for download
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => resolve(blob), "image/png");
      });

      // Check if blob is valid
      if (!blob) {
        throw new Error("Failed to create blob from canvas");
      }

      // Create a temporary link and trigger download
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      link.click();

      // Clean up
      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Failed to add logo to QR code:", error);
    }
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

  async insertQRCodeInPdf(
    pdfBytes: ArrayBuffer,
    qrCodeBase64: string,
    password?: string,
  ) {
    const pdfDoc = await PDFDocument.load(pdfBytes);

    // Convert base64 → ArrayBuffer
    const qrImageBytes = this.base64ToArrayBuffer(qrCodeBase64);
    const qrImage = await pdfDoc.embedPng(qrImageBytes);

    // Embed logo from assets
    let logoImage;
    try {
      // Fetch logo as base64
      const logoResponse = await fetch("assets/images/logo.png");
      const logoBlob = await logoResponse.blob();
      const logoArrayBuffer = await logoBlob.arrayBuffer();
      logoImage = await pdfDoc.embedPng(logoArrayBuffer);
    } catch (err) {
      console.warn("Logo not added:", err);
    }

    const pages = pdfDoc.getPages();
    const page = pages[1] || pages[0];
    console.log(page.getRotation());
    const { width, height } = page.getSize();
    const pageRotation = page.getRotation().angle;

    const qrWidth = 60;
    const qrHeight = 60;
    const marginRight = 52;
    const marginBottom = 80; // gap between the QR's bottom edge and the page bottom

    // const qrX = marginBottom; // <- was width - qrWidth - marginRight
    // const qrY = qrWidth + marginRight;

    const { qrX, qrY } = this.computeQrAnchor(
      pageRotation,
      width,
      height,
      qrWidth,
      qrHeight,
      marginRight,
      marginBottom,
    );
    // Draw QR code
    page.drawImage(qrImage, {
      x: qrX,
      y: qrY,
      width: qrWidth,
      height: qrHeight,
      rotate: degrees(pageRotation),
    });

    // virtual (as-if-unrotated) position of the QR itself, needed as a centering reference
    const normalized = ((pageRotation % 360) + 360) % 360;
    const isSideways = normalized === 90 || normalized === 270;
    const displayWidth = isSideways ? height : width;

    const qrVirtualX = displayWidth - marginRight - qrWidth;
    const qrVirtualY = marginBottom;

    // Logo — centered on the QR, for any rotation
    if (logoImage) {
      const logoWidth = qrWidth * 0.3;
      const logoHeight = qrHeight * 0.3;

      const logoVirtualX = qrVirtualX + (qrWidth - logoWidth) / 2;
      const logoVirtualY = qrVirtualY + (qrHeight - logoHeight) / 2;
      const { x: logoX, y: logoY } = this.computeContentAnchor(
        pageRotation,
        width,
        height,
        logoVirtualX,
        logoVirtualY,
      );

      page.drawImage(logoImage, {
        x: logoX,
        y: logoY,
        width: logoWidth,
        height: logoHeight,
        rotate: degrees(pageRotation),
      });
    }

    // Password — horizontally centered under the QR, for any rotation
    if (password) {
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontSize = 10;
      const textWidth = font.widthOfTextAtSize(password, fontSize);

      const textVirtualX = qrVirtualX + (qrWidth - textWidth) / 2; // true centering, replaces the old "-10"
      const textVirtualY = qrVirtualY - 15; // gap below the QR's bottom edge — tweak to taste
      const { x: textX, y: textY } = this.computeContentAnchor(
        pageRotation,
        width,
        height,
        textVirtualX,
        textVirtualY,
      );

      page.drawText(password, {
        x: textX,
        y: textY,
        size: fontSize,
        font,
        color: rgb(0, 0, 0),
        rotate: degrees(pageRotation),
      });
    }

    return await pdfDoc.save();
  }

  base64ToArrayBuffer(base64: string): ArrayBuffer {
    // Remove data URI prefix if it exists
    const cleanedBase64 = base64.includes(",") ? base64.split(",")[1] : base64;

    const binaryString = window.atob(cleanedBase64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }

  emailListValidator(control: AbstractControl) {
    if (!control.value) return null;
    const emails = control.value.split(",").map((e: string) => e.trim());
    const valid = emails.every((e: string) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e),
    );
    return valid ? null : { invalidEmails: true };
  }

  toggleQRCodeForm(event: Event, serviceDocument: ServiceDocument) {
    event.stopImmediatePropagation();
    this.selectedDocument = serviceDocument;
    this.step = "emailForm";
  }

  private processQrCodePdf(
    serviceDocument: ServiceDocument,
    onComplete: (file: File, pdfBytes: ArrayBuffer) => void,
  ): void {
    if (!serviceDocument) return;

    this.isLoading = true;

    // 1️⃣ Get PDF URL
    this.companyManager
      .getReportDownloadUrlForService(
        this.companyService?.companyId,
        this.companyService?.id,
        serviceDocument.id,
      )
      .subscribe({
        next: ({ url }) => {
          fetch(url)
            .then((res) => res.arrayBuffer())
            .then((pdfBytes) => {
              // 2️⃣ Get QR code
              this.companyManager
                .getQRCode(
                  this.companyService?.companyId,
                  this.companyService?.id,
                  serviceDocument.id,
                )
                .subscribe({
                  next: async (qrResponse) => {
                    try {
                      const modifiedPdfBytes = await this.insertQRCodeInPdf(
                        pdfBytes,
                        qrResponse.qrCodeBase64 ?? "",
                        serviceDocument.passkey,
                      );

                      // 3️⃣ Convert to File
                      const file = new File(
                        [modifiedPdfBytes],
                        `${serviceDocument.description}-with-qr.pdf`,
                        { type: "application/pdf" },
                      );

                      // 4️⃣ Call callback
                      onComplete(file, modifiedPdfBytes);
                    } catch (err) {
                      console.error("Failed to generate QR code PDF:", err);
                      this.alertMessage = "Error generating PDF";
                    } finally {
                      this.isLoading = false;
                    }
                  },
                  error: (err) => {
                    console.error(err);
                    this.alertMessage = "Error fetching QR code";
                    this.isLoading = false;
                  },
                });
            });
        },
        error: (err) => {
          console.error(err);
          this.alertMessage = "Error fetching report URL";
          this.isLoading = false;
        },
      });
  }

  sendQRCodeReportToBackend(): void {
    if (!this.selectedDocument) return;

    this.processQrCodePdf(this.selectedDocument, (file) => {
      const email = this.emailForm.get("email")?.value;
      const cc = this.emailForm.get("cc")?.value;

      this.companyManager
        .sendQrCodeReport(this.selectedDocument!.id, email, cc, file)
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

  downloadQrCodeReport(event: Event, serviceDocument: ServiceDocument): void {
    event.stopImmediatePropagation();
    this.processQrCodePdf(serviceDocument, (file, pdfBytes) => {
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();

      URL.revokeObjectURL(url);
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

  computeQrAnchor(
    pageRotation: number,
    pageWidth: number,
    pageHeight: number,
    qrWidth: number,
    qrHeight: number,
    marginRight: number,
    marginBottom: number,
  ) {
    switch (((pageRotation % 360) + 360) % 360) {
      case 0:
        return { qrX: pageWidth - qrWidth - marginRight, qrY: marginBottom };
      case 90:
        return {
          qrX: pageWidth - marginBottom,
          qrY: pageHeight - marginRight - qrWidth,
        };
      case 180:
        return { qrX: qrWidth + marginRight, qrY: pageHeight - marginBottom };
      case 270:
        return { qrX: marginBottom, qrY: qrWidth + marginRight };
      default:
        throw new Error(`Unsupported page rotation: ${pageRotation}`);
    }
  }

  private computeContentAnchor(
    pageRotation: number,
    contentWidth: number,
    contentHeight: number,
    virtualX: number,
    virtualY: number,
  ) {
    switch (((pageRotation % 360) + 360) % 360) {
      case 0:
        return { x: virtualX, y: virtualY };
      case 90:
        return { x: contentWidth - virtualY, y: virtualX };
      case 180:
        return { x: contentWidth - virtualX, y: contentHeight - virtualY };
      case 270:
        return { x: virtualY, y: contentHeight - virtualX };
      default:
        throw new Error(`Unsupported page rotation: ${pageRotation}`);
    }
  }
}
