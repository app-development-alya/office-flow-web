import { CommonModule } from "@angular/common";
import { Component } from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatDialogRef, MatDialogModule } from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatSelectModule } from "@angular/material/select";
import { PayrollService } from "../../../common/services/payroll-service";
import { AuthService } from "../../auth/auth.service";

@Component({
  selector: "app-generate-payroll-run-modal",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
  ],
  templateUrl: "./generate-payroll-run-modal.component.html",
  styleUrl: "./generate-payroll-run-modal.component.scss",
})
export class GeneratePayrollRunModalComponent {
  form: FormGroup;
  months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  years: number[];
  isSaving = false;
  errorMessage: string | null = null;
  currencies: { code: string; label: string }[];
  constructor(
    private fb: FormBuilder,
    private payrollService: PayrollService,
    private dialogRef: MatDialogRef<GeneratePayrollRunModalComponent>,
    private authService: AuthService,
  ) {
    const now = new Date();
    this.years = [
      now.getFullYear() - 1,
      now.getFullYear(),
      now.getFullYear() + 1,
    ];

    const role = this.authService.getUser()?.role?.toLowerCase();
    const allCurrencies = [
      { code: "AED", label: "AED – UAE Dirham" },
      { code: "INR", label: "INR – Indian Rupee" },
    ];

    // restrictedadmin can only run INR payroll
    const options =
      role === "restrictedadmin"
        ? allCurrencies.filter((c) => c.code === "INR")
        : allCurrencies;

    // "All currencies" only makes sense when there is more than one
    this.currencies =
      options.length > 1
        ? [{ code: "ALL", label: "All currencies" }, ...options]
        : options;

    this.form = this.fb.group({
      currency: [this.currencies[0].code, Validators.required],
      month: [now.getMonth() + 1, Validators.required],
      year: [now.getFullYear(), Validators.required],
    });
  }
  cancel() {
    this.dialogRef.close(false);
  }

  save() {
    if (this.form.invalid) return;
    this.isSaving = true;
    this.errorMessage = null;
    const { month, year, currency } = this.form.value;

    const request$ =
      currency === "ALL"
        ? this.payrollService.generateAllPayrollRuns(month, year)
        : this.payrollService.generatePayrollRun(month, year, currency);

    request$.subscribe({
      next: (res: any) => {
        this.isSaving = false;
        if (currency !== "ALL") {
          this.dialogRef.close(true);
          return;
        }
        const results: any[] = res.results || [];
        const summary = this.summarize(results);
        if (!results.some((r) => r.status === "created")) {
          this.errorMessage = summary; // nothing created: stay open and explain
          return;
        }
        this.dialogRef.close({ message: summary });
      },
      error: (error) => {
        this.isSaving = false;
        this.errorMessage =
          error.error?.message || "Failed to generate payroll run";
      },
    });
  }

  private summarize(results: any[]): string {
    return results
      .map((r) => {
        switch (r.status) {
          case "created":
            return `${r.currency}: ${r.employeesProcessed} employees`;
          case "exists":
            return `${r.currency}: already generated`;
          case "no_employees":
            return `${r.currency}: no eligible employees`;
          default:
            return `${r.currency}: ${r.message || "failed"}`;
        }
      })
      .join(" · ");
  }

  // Only show the currency picker when there is an actual choice
  get showCurrency(): boolean {
    return this.currencies.length > 1;
  }
}
