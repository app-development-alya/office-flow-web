import { Component, inject, Inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { HttpEventType } from "@angular/common/http";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { DashboardService } from "../../home/dashboard.service";
import {
  REMARK_TYPES,
  REMARK_TYPE_LABELS,
  RemarkType,
  ServiceRemark,
} from "../../../model/service-dashboard";
import { AuthService } from "../../auth/auth.service";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";

export interface ServiceRemarksDialogData {
  companyServiceId: number;
  serviceName?: string;
  serviceNumber?: string;
  companyName?: string;
}

@Component({
  selector: "app-service-remarks-dialog",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <h2 mat-dialog-title>
      Remarks
      <span class="dialog-subtitle" *ngIf="data.serviceName"
        >{{ data.serviceNumber }} - {{ data.serviceName }} —
        {{ data.companyName }}</span
      >
    </h2>

    <mat-dialog-content>
      <div class="remarks-loading" *ngIf="isLoading">
        <mat-spinner diameter="28"></mat-spinner>
      </div>

      <ul class="remarks-history" *ngIf="!isLoading && remarks.length">
        <li *ngFor="let r of remarks">
          <ng-container *ngIf="editingRemarkId !== r.id; else editTemplate">
            <p class="remark-text">{{ r.remark }}</p>
            <p class="remark-meta">
              <span class="remark-type-badge">{{ r.remarkTypeLabel }}</span>
              {{ r.employeeName }} ·
              {{ r.createdAt | date: "MMM d, y, h:mm a" }}
            </p>
            <ul class="remark-attachments" *ngIf="r.attachments.length">
              <li *ngFor="let a of r.attachments">
                <a [href]="a.url" target="_blank" rel="noopener">{{
                  a.name
                }}</a>
              </li>
            </ul>
            <div class="remark-actions" *ngIf="canModify(r)">
              <button
                type="button"
                class="remark-action-btn"
                (click)="startEdit(r)"
                [disabled]="isSaving || deletingRemarkId === r.id"
              >
                Edit
              </button>
              <button
                type="button"
                class="remark-action-btn remark-action-danger"
                (click)="confirmDelete(r)"
                [disabled]="isSaving || deletingRemarkId === r.id"
              >
                {{ deletingRemarkId === r.id ? "Deleting…" : "Delete" }}
              </button>
            </div>
          </ng-container>

          <ng-template #editTemplate>
            <div class="remark-edit-block">
              <mat-form-field appearance="outline" class="remark-input">
                <mat-label>Remark type</mat-label>
                <mat-select
                  [(ngModel)]="editRemarkType"
                  [ngModelOptions]="{ standalone: true }"
                  [disabled]="isEditSaving"
                >
                  <mat-option *ngFor="let type of remarkTypes" [value]="type">
                    {{ remarkTypeLabels[type] }}
                  </mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" class="remark-input">
                <mat-label>Remark</mat-label>
                <textarea
                  matInput
                  rows="3"
                  [(ngModel)]="editRemarkText"
                  [ngModelOptions]="{ standalone: true }"
                  [disabled]="isEditSaving"
                ></textarea>
              </mat-form-field>

              <ul class="remark-attachments" *ngIf="r.attachments.length">
                <li
                  *ngFor="let a of r.attachments"
                  [class.attachment-removed]="
                    editAttachmentsToRemove.includes(a.id)
                  "
                >
                  <a [href]="a.url" target="_blank" rel="noopener">{{
                    a.name
                  }}</a>
                  <button
                    type="button"
                    class="remove-file"
                    [disabled]="isEditSaving"
                    (click)="toggleRemoveAttachment(a.id)"
                  >
                    {{ editAttachmentsToRemove.includes(a.id) ? "Undo" : "×" }}
                  </button>
                </li>
              </ul>

              <div class="attachment-row">
                <button
                  mat-stroked-button
                  type="button"
                  class="action-chip"
                  [disabled]="
                    isEditSaving ||
                    r.attachments.length -
                      editAttachmentsToRemove.length +
                      editNewFiles.length >=
                      5
                  "
                  (click)="editFileInput.click()"
                >
                  Attach files
                </button>
                <input
                  #editFileInput
                  type="file"
                  hidden
                  multiple
                  accept=".png,.jpg,.jpeg,.webp,.pdf,.doc,.docx,.xls,.xlsx"
                  (change)="onEditFilesSelected($event, r)"
                />
              </div>

              <ul class="selected-files" *ngIf="editNewFiles.length">
                <li *ngFor="let file of editNewFiles; let i = index">
                  <span class="file-name">{{ file.name }}</span>
                  <span class="file-size">{{ formatFileSize(file.size) }}</span>
                  <button
                    type="button"
                    class="remove-file"
                    [disabled]="isEditSaving"
                    (click)="removeEditFile(i)"
                  >
                    ×
                  </button>
                </li>
              </ul>

              <div
                class="upload-progress"
                *ngIf="isEditSaving && editNewFiles.length"
              >
                <div
                  class="upload-progress-bar"
                  [style.width.%]="editUploadProgress"
                ></div>
                <span>{{ editUploadProgress }}%</span>
              </div>
              <p class="remark-error" *ngIf="editError">{{ editError }}</p>

              <div class="remark-edit-actions">
                <button
                  mat-button
                  type="button"
                  class="action-chip"
                  (click)="cancelEdit()"
                  [disabled]="isEditSaving"
                >
                  Cancel
                </button>
                <button
                  mat-flat-button
                  color="primary"
                  type="button"
                  class="action-chip"
                  (click)="saveEdit(r)"
                  [disabled]="isEditSaving"
                >
                  {{ isEditSaving ? "Saving..." : "Save" }}
                </button>
              </div>
            </div>
          </ng-template>
        </li>
      </ul>

      <p class="no-data-text" *ngIf="!isLoading && !remarks.length">
        No remarks yet.
      </p>

      <div class="remark-composer" *ngIf="!editingRemarkId">
        <mat-form-field appearance="outline" class="remark-input">
          <mat-label>Remark type</mat-label>
          <mat-select [(ngModel)]="selectedRemarkType" [disabled]="isSaving">
            <mat-option *ngFor="let type of remarkTypes" [value]="type">
              {{ remarkTypeLabels[type] }}
            </mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="remark-input">
          <mat-label>Add a remark</mat-label>
          <textarea
            matInput
            rows="3"
            [(ngModel)]="newRemark"
            [disabled]="isSaving"
          ></textarea>
        </mat-form-field>

        <div class="attachment-row">
          <button
            mat-stroked-button
            type="button"
            class="action-chip"
            [disabled]="isSaving || selectedFiles.length >= 5"
            (click)="fileInput.click()"
          >
            Attach files
          </button>
          <input
            #fileInput
            type="file"
            hidden
            multiple
            accept=".png,.jpg,.jpeg,.webp,.pdf,.doc,.docx,.xls,.xlsx"
            (change)="onFilesSelected($event)"
          />
          <span class="attachment-hint" *ngIf="selectedFiles.length"
            >{{ selectedFiles.length }}/5</span
          >
        </div>

        <ul class="selected-files" *ngIf="selectedFiles.length">
          <li *ngFor="let file of selectedFiles; let i = index">
            <span class="file-name">{{ file.name }}</span>
            <span class="file-size">{{ formatFileSize(file.size) }}</span>
            <button
              type="button"
              class="remove-file"
              [disabled]="isSaving"
              (click)="removeFile(i)"
            >
              ×
            </button>
          </li>
        </ul>

        <div class="upload-progress" *ngIf="isSaving && selectedFiles.length">
          <div
            class="upload-progress-bar"
            [style.width.%]="uploadProgress"
            [class.processing]="isUploadComplete"
          ></div>
          <span>{{
            isUploadComplete ? "Processing…" : uploadProgress + "%"
          }}</span>
        </div>
        <p class="remark-error" *ngIf="error">{{ error }}</p>
      </div>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button
        mat-button
        (click)="close()"
        class="action-chip"
        [disabled]="isSaving || isEditSaving"
      >
        Close
      </button>
      <button
        mat-flat-button
        color="primary"
        *ngIf="!editingRemarkId"
        [disabled]="isSaving"
        (click)="submit()"
        class="action-chip"
      >
        {{ isSaving ? "Saving..." : "Add remark" }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .dialog-subtitle {
        display: block;
        font-size: 12px;
        font-weight: 400;
        color: #6b7280;
        margin-top: 2px;
      }
      .remarks-loading {
        display: flex;
        justify-content: center;
        padding: 20px 0;
      }
      .remarks-history {
        list-style: none;
        margin: 0 0 12px;
        padding: 0;
        max-height: 220px;
        overflow-y: auto;
      }
      .remarks-history li {
        padding: 8px 0;
        border-bottom: 1px solid #f3f4f6;
      }
      .remarks-history li:last-child {
        border-bottom: none;
      }
      .remark-text {
        margin: 0 0 2px;
        font-size: 13px;
        color: #1f2937;
      }
      .remark-meta {
        margin: 0;
        font-size: 11px;
        color: #9ca3af;
      }
      .remark-type-badge {
        display: inline-block;
        font-size: 10px;
        font-weight: 500;
        color: #374151;
        background: #f3f4f6;
        border-radius: 10px;
        padding: 1px 8px;
        margin-right: 6px;
      }
      .remark-attachments {
        list-style: none;
        margin: 4px 0 0;
        padding: 0;
      }
      .remark-attachments li {
        font-size: 11px;
      }
      .remark-attachments a {
        color: #2563eb;
        text-decoration: none;
      }
      .remark-attachments a:hover {
        text-decoration: underline;
      }
      .remark-input {
        width: 100%;
      }
      .remark-error {
        font-size: 12px;
        color: #dc2626;
        margin: -8px 0 8px;
      }
      .no-data-text {
        font-size: 13px;
        color: #9ca3af;
        text-align: center;
        padding: 12px 0;
      }
      .attachment-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 4px 0 8px;
      }
      .attachment-hint {
        font-size: 11px;
        color: #9ca3af;
      }
      .selected-files {
        list-style: none;
        margin: 0 0 8px;
        padding: 0;
      }
      .selected-files li {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: #1f2937;
        padding: 4px 0;
      }
      .file-name {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .file-size {
        color: #9ca3af;
        font-size: 11px;
      }
      .remove-file {
        border: none;
        background: none;
        color: #9ca3af;
        cursor: pointer;
        font-size: 16px;
        line-height: 1;
        padding: 0 4px;
      }
      .remove-file:hover {
        color: #dc2626;
      }
      .upload-progress {
        position: relative;
        height: 16px;
        background: #93c5fd;
        border-radius: 8px;
        margin: -4px 0 8px;
        overflow: hidden;
        font-size: 10px;
      }
      .upload-progress-bar {
        position: absolute;
        inset: 0;
        background: #93c5fd;
        transition: width 0.2s ease;
      }
      .upload-progress span {
        position: relative;
        display: block;
        text-align: center;
        line-height: 16px;
        color: #1f2937;
      }
      .action-chip {
        font-size: 11px;
        line-height: 30px;
        border-radius: 20px;
        padding: 0 14px;

        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
          margin-right: 4px;
          vertical-align: middle;
        }
      }
      .upload-progress-bar.processing {
        background: #93c5fd; /* same color or a lighter shade */
        animation: pulse 1.2s ease-in-out infinite;
      }

      .remark-actions {
        display: flex;
        gap: 12px;
        margin-top: 4px;
      }
      .remark-action-btn {
        border: none;
        background: none;
        color: #2563eb;
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        padding: 0;
      }
      .remark-action-btn:hover {
        text-decoration: underline;
      }
      .remark-action-danger {
        color: #dc2626;
      }
      .remark-edit-block {
        padding: 4px 0 8px;
      }
      .remark-edit-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 4px;
      }
      .attachment-removed a {
        text-decoration: line-through;
        color: #9ca3af;
      }
      @keyframes pulse {
        0%,
        100% {
          opacity: 1;
        }
        50% {
          opacity: 0.55;
        }
      }
    `,
  ],
})
export class ServiceRemarksDialogComponent {
  remarks: ServiceRemark[] = [];
  isLoading = true;
  isSaving = false;
  newRemark = "";
  error: string | null = null;

  remarkTypes = REMARK_TYPES;
  remarkTypeLabels = REMARK_TYPE_LABELS;
  selectedRemarkType: RemarkType | null = null;
  selectedFiles: File[] = [];
  uploadProgress = 0;
  isUploadComplete = false;

  private readonly MAX_FILES = 5;
  private readonly MAX_FILE_SIZE = 10 * 1024 * 1024;
  private readonly ALLOWED_MIME_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ]);

  editingRemarkId: number | null = null;
  editRemarkText = "";
  editRemarkType: RemarkType | null = null;
  editAttachmentsToRemove: number[] = [];
  editNewFiles: File[] = [];
  isEditSaving = false;
  editUploadProgress = 0;
  editError: string | null = null;
  deletingRemarkId: number | null = null;

  private currentEmployeeId?: string;
  private currentRole = "";
  private hasChanges = false; // tracks edits/deletes made mid-dialog, so `close()` can report them
  private readonly ADMIN_ROLES = [
    "superadmin",
    "admin",
    "restrictedadmin",
    "proadmin",
    "hr&marketingadmin",
    "accountingadmin",
  ];
  dialog = inject(MatDialog);
  constructor(
    private dashboardService: DashboardService,
    private dialogRef: MatDialogRef<ServiceRemarksDialogComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: ServiceRemarksDialogData,
    private authService: AuthService,
  ) {
    this.currentEmployeeId = this.authService.getUser()?.employeeId;
    this.currentRole = (this.authService.getUser()?.role || "").toLowerCase();
    this.loadRemarks();
  }

  loadRemarks(): void {
    this.isLoading = true;
    this.dashboardService
      .getServiceRemarks(this.data.companyServiceId)
      .subscribe({
        next: (res) => {
          this.remarks = res.data || [];
          this.isLoading = false;
        },
        error: () => {
          this.error = "Couldn't load remarks history.";
          this.isLoading = false;
        },
      });
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = "";

    if (this.selectedFiles.length + files.length > this.MAX_FILES) {
      this.error = `You can attach up to ${this.MAX_FILES} files.`;
      return;
    }

    for (const file of files) {
      if (!this.ALLOWED_MIME_TYPES.has(file.type)) {
        this.error = `"${file.name}" isn't a supported file type.`;
        return;
      }
      if (file.size > this.MAX_FILE_SIZE) {
        this.error = `"${file.name}" is larger than 10MB.`;
        return;
      }
    }

    this.error = null;
    this.selectedFiles = [...this.selectedFiles, ...files];
  }

  removeFile(index: number): void {
    this.selectedFiles = this.selectedFiles.filter((_, i) => i !== index);
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  submit(): void {
    if (!this.newRemark.trim()) {
      this.error = "Enter a remark first.";
      return;
    }
    if (!this.selectedRemarkType) {
      this.error = "Select a remark type first.";
      return;
    }
    this.error = null;
    this.isSaving = true;
    this.uploadProgress = 0;
    this.isUploadComplete = false;

    this.dashboardService
      .addServiceRemark({
        companyServiceId: this.data.companyServiceId,
        remark: this.newRemark.trim(),
        remarkType: this.selectedRemarkType,
        attachments: this.selectedFiles,
      })
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
            if (this.uploadProgress >= 100) {
              this.isUploadComplete = true;
            }
          } else if (event.type === HttpEventType.Response) {
            this.isSaving = false;
            this.dialogRef.close(true);
          }
        },
        error: () => {
          this.error = "Couldn't save remark. Try again.";
          this.isSaving = false;
          this.isUploadComplete = false;
        },
      });
  }

  close(): void {
    this.dialogRef.close(this.hasChanges);
  }

  canModify(remark: ServiceRemark): boolean {
    // Falls back to admin-only if `employeeId` isn't present on the remark yet — see note above.
    const isOwner =
      (remark as any).employeeId != null &&
      (remark as any).employeeId === this.currentEmployeeId;
    return isOwner || this.ADMIN_ROLES.includes(this.currentRole);
  }

  startEdit(r: ServiceRemark): void {
    this.editingRemarkId = r.id;
    this.editRemarkText = r.remark;
    this.editRemarkType = r.remarkType;
    this.editAttachmentsToRemove = [];
    this.editNewFiles = [];
    this.editError = null;
    this.isEditSaving = false;
    this.editUploadProgress = 0;
  }

  cancelEdit(): void {
    this.editingRemarkId = null;
    this.editRemarkText = "";
    this.editRemarkType = null;
    this.editAttachmentsToRemove = [];
    this.editNewFiles = [];
    this.editError = null;
  }

  toggleRemoveAttachment(attachmentId: number): void {
    this.editAttachmentsToRemove = this.editAttachmentsToRemove.includes(
      attachmentId,
    )
      ? this.editAttachmentsToRemove.filter((id) => id !== attachmentId)
      : [...this.editAttachmentsToRemove, attachmentId];
  }

  onEditFilesSelected(event: Event, r: ServiceRemark): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = "";

    const remaining =
      r.attachments.length -
      this.editAttachmentsToRemove.length +
      this.editNewFiles.length;
    if (remaining + files.length > this.MAX_FILES) {
      this.editError = `You can attach up to ${this.MAX_FILES} files total.`;
      return;
    }
    for (const file of files) {
      if (!this.ALLOWED_MIME_TYPES.has(file.type)) {
        this.editError = `"${file.name}" isn't a supported file type.`;
        return;
      }
      if (file.size > this.MAX_FILE_SIZE) {
        this.editError = `"${file.name}" is larger than 10MB.`;
        return;
      }
    }
    this.editError = null;
    this.editNewFiles = [...this.editNewFiles, ...files];
  }

  removeEditFile(index: number): void {
    this.editNewFiles = this.editNewFiles.filter((_, i) => i !== index);
  }

  saveEdit(r: ServiceRemark): void {
    if (!this.editRemarkText.trim()) {
      this.editError = "Enter a remark first.";
      return;
    }
    if (!this.editRemarkType) {
      this.editError = "Select a remark type first.";
      return;
    }

    this.editError = null;
    this.isEditSaving = true;
    this.editUploadProgress = 0;

    this.dashboardService
      .updateServiceRemark({
        remarkId: r.id,
        remark: this.editRemarkText.trim(),
        remarkType: this.editRemarkType,
        removeAttachmentIds: this.editAttachmentsToRemove,
        attachments: this.editNewFiles,
      })
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.editUploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
          } else if (event.type === HttpEventType.Response) {
            this.isEditSaving = false;
            this.hasChanges = true;
            this.cancelEdit();
            this.loadRemarks(); // re-fetch so attachment IDs/urls stay in sync with the server
          }
        },
        error: () => {
          this.editError = "Couldn't save changes. Try again.";
          this.isEditSaving = false;
        },
      });
  }

  confirmDeleteRemark(r: ServiceRemark) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete ${r.remark}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.deletingRemarkId = r.id;
        this.dashboardService.deleteServiceRemark(r.id).subscribe({
          next: () => {
            this.remarks = this.remarks.filter((remark) => remark.id !== r.id);
            this.deletingRemarkId = null;
            this.hasChanges = true;
          },
          error: () => {
            this.error = "Couldn't delete remark. Try again.";
            this.deletingRemarkId = null;
          },
        });
      }
    });
  }

  confirmDelete(r: ServiceRemark): void {
    this.confirmDeleteRemark(r);
  }
}
