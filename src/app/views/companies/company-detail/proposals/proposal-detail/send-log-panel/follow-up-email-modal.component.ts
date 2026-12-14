import { Component, Inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from "@angular/forms";
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogModule,
} from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";

export interface FollowUpEmailResult {
  email: string;
  cc: string;
  notes: string;
}

@Component({
  selector: "app-follow-up-email-modal",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>Send Follow-Up Email</h2>
    <mat-dialog-content>
      <p class="dialog-subtitle">
        Proposal <strong>{{ data.proposalNumber }}</strong>
      </p>
      <form [formGroup]="form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>To</mat-label>
          <input
            matInput
            formControlName="email"
            placeholder="email@example.com, another@example.com"
          />
          <mat-error *ngIf="form.get('email')?.hasError('required')">
            At least one recipient is required
          </mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>CC (optional)</mat-label>
          <input matInput formControlName="cc" placeholder="cc@example.com" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Notes (optional)</mat-label>
          <textarea
            matInput
            formControlName="notes"
            rows="4"
            placeholder="Add a personal message..."
          ></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="dialogRef.close(null)">Cancel</button>
      <button
        mat-raised-button
        color="primary"
        [disabled]="form.invalid"
        (click)="submit()"
      >
        Send
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .dialog-subtitle {
        font-size: 13px;
        color: #666;
        margin-bottom: 16px;
      }
      .full-width {
        width: 100%;
        margin-bottom: 8px;
      }
    `,
  ],
})
export class FollowUpEmailModalComponent {
  form: FormGroup;

  constructor(
    public dialogRef: MatDialogRef<FollowUpEmailModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { proposalNumber: string },
    fb: FormBuilder,
  ) {
    this.form = fb.group({
      email: ["", Validators.required],
      cc: [""],
      notes: [""],
    });
  }

  submit(): void {
    if (this.form.invalid) return;
    this.dialogRef.close(this.form.value as FollowUpEmailResult);
  }
}
