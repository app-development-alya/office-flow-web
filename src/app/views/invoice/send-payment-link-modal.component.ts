import { Component, Inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import { MatIcon } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { CompanyManager } from "../companies/company.manager";
import { EmailAutocompleteDirective } from "../employees/email-autocomplete-directive";
import { validateEmails } from "../../common/email.format";

export interface SendPaymentLinkData {
  invoiceId: string | number;
  invoiceNumber: string;
  link: string;
  defaultEmail?: string;
}

@Component({
  selector: "app-send-payment-link-modal",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatInputModule,
    MatButtonModule,
    MatIcon,
    MatProgressBarModule,
    EmailAutocompleteDirective,
  ],
  template: `
    @if (isSending) {
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
    }
    <h2 mat-dialog-title>Send payment link</h2>

    <mat-dialog-content>
      <p class="meta">
        Invoice <strong>{{ data.invoiceNumber }}</strong>
      </p>
      <div class="link-preview">
        <mat-icon>link</mat-icon>
        <span>{{ data.link }}</span>
      </div>

      <form [formGroup]="form" class="send-form">
        <mat-form-field appearance="fill" style="width: 100%;">
          <mat-label>Email</mat-label>
          <input matInput formControlName="email" appEmailAutocomplete />
          <mat-hint>Separate multiple emails with commas</mat-hint>
          <mat-error *ngIf="form.get('email')?.errors?.['required']">
            Email is required.
          </mat-error>
          <mat-error *ngIf="form.get('email')?.errors?.['invalidEmails']">
            Please enter valid email addresses separated by commas.
          </mat-error>
        </mat-form-field>

        <mat-form-field appearance="fill" style="width: 100%;">
          <mat-label>CC (optional)</mat-label>
          <input matInput formControlName="cc" appEmailAutocomplete />
          <mat-error *ngIf="form.get('cc')?.errors?.['invalidEmails']">
            Please enter valid email addresses separated by commas.
          </mat-error>
        </mat-form-field>
      </form>

      @if (errorMessage) {
        <p class="error">{{ errorMessage }}</p>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button
        mat-button
        type="button"
        class="action-chip"
        (click)="onCancel()"
        [disabled]="isSending"
      >
        CANCEL
      </button>
      <button
        mat-flat-button
        color="primary"
        type="button"
        class="action-chip"
        [disabled]="form.invalid || isSending"
        (click)="onSend()"
      >
        SEND
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .meta {
        font-size: 13px;
        color: #8a8a99;
        margin: 0 0 8px;
      }
      .meta strong {
        color: #26283b;
      }
      .link-preview {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        margin-bottom: 16px;
        background: #eef0fb;
        border-radius: 10px;
        font-size: 12px;
        color: var(--cui-primary);
      }
      .link-preview mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        flex-shrink: 0;
      }
      .link-preview span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .send-form mat-form-field {
        margin-bottom: 4px;
      }
      .error {
        color: #c62828;
        font-size: 12px;
        margin: 8px 0 0;
      }
      .action-chip {
        font-size: 11px;
        border-radius: 20px;
        margin-bottom: 8px;
        margin-right: 8px;
      }
      .action-chip mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        margin-right: 4px;
      }
    `,
  ],
})
export class SendPaymentLinkModalComponent {
  form: FormGroup;
  isSending = false;
  errorMessage: string | null = null;

  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private dialogRef: MatDialogRef<SendPaymentLinkModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: SendPaymentLinkData,
  ) {
    this.form = this.fb.group({
      email: [
        data.defaultEmail ?? "",
        [Validators.required, validateEmails.bind(this)],
      ],
      cc: [null, [this.optionalEmails]],
    });
  }

  // CC is optional: only validate it when something is typed
  // CC is optional: only validate it when something is typed
  private optionalEmails = (c: AbstractControl): ValidationErrors | null =>
    c.value && String(c.value).trim() ? validateEmails(c as FormControl) : null;

  onSend(): void {
    if (this.form.invalid || this.isSending) return;

    const email = (this.form.value.email ?? "").replace(/\s/g, "");
    const cc = (this.form.value.cc ?? "").replace(/\s/g, "");

    this.isSending = true;
    this.errorMessage = null;

    this.companyManager
      .sendPaymentLinkToClient(
        email,
        this.data.invoiceId,
        this.data.link,
        cc || undefined,
      )
      .subscribe({
        next: () => {
          this.isSending = false;
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.isSending = false;
          this.errorMessage =
            error.message || "Could not send the link. Please try again.";
        },
      });
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
}
