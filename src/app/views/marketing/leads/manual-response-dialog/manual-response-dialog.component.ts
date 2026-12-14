// components/manual-response-dialog/manual-response-dialog.component.ts
import { Component, Inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogModule,
} from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatRadioModule } from "@angular/material/radio";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatNativeDateModule } from "@angular/material/core";
import { MatButtonModule } from "@angular/material/button";
import { MatSnackBar } from "@angular/material/snack-bar";
import { QuestionnaireInviteDetail } from "src/app/model/questionnaire";
import { LeadManager } from "../leads.manager";
import { MatIcon } from "@angular/material/icon";

@Component({
  selector: "app-manual-response-dialog",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
    MatIcon,
  ],
  templateUrl: "./manual-response-dialog.component.html",
  styleUrl: "./manual-response-dialog.component.scss",
})
export class ManualResponseDialogComponent implements OnInit {
  form!: FormGroup;
  submitting = false;

  constructor(
    private fb: FormBuilder,
    private leadManager: LeadManager,
    private snackBar: MatSnackBar,
    private dialogRef: MatDialogRef<ManualResponseDialogComponent>,
    @Inject(MAT_DIALOG_DATA)
    public data: { leadId: string; detail: QuestionnaireInviteDetail },
  ) {}

  ngOnInit(): void {
    const group: Record<string, any> = {};
    const existingAnswers = this.data.detail.answers || {};
    for (const q of this.data.detail.questions) {
      const validators = q.required ? [Validators.required] : [];
      const existing = existingAnswers[q.id];
      group[q.id] =
        q.type === "checkbox"
          ? [existing || [], validators]
          : [existing || "", validators];
    }
    this.form = this.fb.group(group);
  }

  isCheckboxChecked(questionId: string, option: string): boolean {
    return (this.form.get(questionId)?.value || []).includes(option);
  }

  onCheckboxToggle(questionId: string, option: string, checked: boolean): void {
    const control = this.form.get(questionId);
    const current: string[] = control?.value || [];
    control?.setValue(
      checked ? [...current, option] : current.filter((v) => v !== option),
    );
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.leadManager
      .submitManualResponse(this.data.detail.inviteId, this.form.value)
      .subscribe({
        next: () => {
          this.snackBar.open("Response recorded", "Close", { duration: 2000 });
          this.dialogRef.close(true);
        },
        error: (err) => {
          this.submitting = false;
          this.snackBar.open(
            err?.error?.message || "Failed to record response",
            "Close",
            { duration: 3000 },
          );
        },
      });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }
}
