import { CommonModule } from "@angular/common";
import { Component, Inject } from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import {
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogModule,
} from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatNativeDateModule } from "@angular/material/core";
import { MatSelectModule } from "@angular/material/select";
import { PayrollService } from "../../../common/services/payroll-service";
import { EmployeeSalaryStructure } from "../../../model/payroll";
import { AuthService } from "../../auth/auth.service";

@Component({
  selector: "app-salary-structure-modal",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSelectModule,
  ],
  templateUrl: "./salary-structure-modal.component.html",
  styleUrl: "./salary-structure-modal.component.scss",
})
export class SalaryStructureModalComponent {
  form: FormGroup;
  isSaving = false;
  errorMessage: string | null = null;

  readonly currencies: { code: string; label: string }[];

  constructor(
    private fb: FormBuilder,
    private payrollService: PayrollService,
    private dialogRef: MatDialogRef<SalaryStructureModalComponent>,
    private authService: AuthService,
    @Inject(MAT_DIALOG_DATA)
    public data: {
      employeeId: string;
      current: EmployeeSalaryStructure | null;
    },
  ) {
    const isRestrictedAdmin =
      this.authService.getUser()?.role?.toLowerCase() === "restrictedadmin";

    const all = [
      { code: "AED", label: "AED - UAE Dirham" },
      { code: "INR", label: "INR - Indian Rupee" },
    ];
    this.currencies = isRestrictedAdmin
      ? all.filter((c) => c.code === "INR")
      : all;
    this.form = this.fb.group({
      currency: [
        isRestrictedAdmin ? "INR" : data.current?.currency || "AED",
        Validators.required,
      ],
      basicSalary: [data.current?.basicSalary || null, Validators.required],
      housingAllowance: [data.current?.housingAllowance || 0],
      transportAllowance: [data.current?.transportAllowance || 0],
      otherAllowance: [data.current?.otherAllowance || 0],
      effectiveFrom: [new Date(), Validators.required],
    });
  }

  save() {
    if (this.form.invalid) return;
    this.isSaving = true;
    this.errorMessage = null;
    this.payrollService
      .saveSalaryStructure(this.data.employeeId, this.form.value)
      .subscribe({
        next: () => {
          this.isSaving = false;
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.isSaving = false;
          this.errorMessage =
            error.error?.message || "Failed to save salary structure";
        },
      });
  }

  cancel() {
    this.dialogRef.close(false);
  }
  get selectedCurrency(): string {
    return this.form.get("currency")?.value;
  }

  get currencyChanged(): boolean {
    return (
      !!this.data.current &&
      this.selectedCurrency !== this.data.current.currency
    );
  }
}
