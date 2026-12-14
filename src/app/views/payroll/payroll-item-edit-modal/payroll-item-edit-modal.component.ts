import { CommonModule } from "@angular/common";
import { Component, Inject } from "@angular/core";
import { FormBuilder, FormGroup, ReactiveFormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import {
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogModule,
} from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { PayrollItem } from "../../../model/payroll";
import { PayrollService } from "src/app/common/services/payroll-service";

@Component({
  selector: "app-payroll-item-edit-modal",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: "./payroll-item-edit-modal.component.html",
  styleUrl: "./payroll-item-edit-modal.component.scss",
})
export class PayrollItemEditModalComponent {
  form: FormGroup;
  isSaving = false;
  errorMessage: string | null = null;

  constructor(
    private fb: FormBuilder,
    private payrollService: PayrollService,
    private dialogRef: MatDialogRef<PayrollItemEditModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: PayrollItem,
  ) {
    this.form = this.fb.group({
      bonus: [data.bonus || 0],
      otherAdditions: [data.otherAdditions || 0],
      otherDeductions: [data.otherDeductions || 0],
      notes: [data.notes || ""],
    });
  }

  save() {
    this.isSaving = true;
    this.errorMessage = null;
    this.payrollService
      .updatePayrollItem(this.data.id, this.form.value)
      .subscribe({
        next: () => {
          this.isSaving = false;
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.isSaving = false;
          this.errorMessage =
            error.error?.message || "Failed to update payroll item";
        },
      });
  }

  cancel() {
    this.dialogRef.close(false);
  }
}
