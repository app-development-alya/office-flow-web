import { CommonModule } from "@angular/common";
import { Component, Inject, OnInit } from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { EmployeeService } from "../../../employees/employee.service";
import { EmployeeBankDetails } from "../../../../model/employee-bank-details";

// Matches either a UAE IBAN (AE + 21 digits) OR an Indian IFSC (4 letters, 0, 6 alphanumeric)
const UAE_IBAN_OR_IFSC_PATTERN = /^(AE\d{21}|[A-Z]{4}0[A-Z0-9]{6})$/;

@Component({
  selector: "app-employee-bank-details-modal",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  templateUrl: "./employee-bank-details-modal.component.html",
  styleUrl: "./employee-bank-details-modal.component.scss",
})
export class EmployeeBankDetailsModalComponent implements OnInit {
  form!: FormGroup;
  isLoading = false;
  isSaving = false;
  errorMessage: string | null = null;

  showAccountNumber = false;
  showIban = false;

  employeeBankDetail?: EmployeeBankDetails;

  constructor(
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    private dialogRef: MatDialogRef<EmployeeBankDetailsModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: EmployeeBankDetails,
  ) {
    this.employeeBankDetail = data;
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      bankName: [
        this.employeeBankDetail?.bankDetails?.bankName ?? "",
        [Validators.required, Validators.maxLength(255)],
      ],
      accountNumber: [
        this.employeeBankDetail?.bankDetails?.accountNumber ?? "",
        [Validators.required, Validators.pattern(/^[0-9]{5,34}$/)],
      ],
      iban: [
        this.employeeBankDetail?.bankDetails?.iban ?? "",
        [Validators.required, Validators.pattern(UAE_IBAN_OR_IFSC_PATTERN)],
      ],
      branch: [
        this.employeeBankDetail?.bankDetails?.branch ?? "",
        [Validators.maxLength(255)],
      ],
    });

    this.loadBankDetails();
  }

  loadBankDetails(): void {
    this.isLoading = true;
    this.employeeService
      .getBankDetailsOfEmployee(this.employeeBankDetail?.employee?.id)
      .subscribe({
        next: (response) => {
          this.isLoading = false;
          const bankDetails = response?.data?.bankDetails;
          if (bankDetails) {
            this.form.patchValue({
              bankName: bankDetails.bankName,
              accountNumber: bankDetails.accountNumber,
              iban: bankDetails.iban,
              branch: bankDetails.branch,
            });
          }
        },
        error: (error) => {
          this.isLoading = false;
          this.errorMessage = error.message || "Could not load bank details";
        },
      });
  }

  toggleAccountNumberVisibility(): void {
    this.showAccountNumber = !this.showAccountNumber;
  }

  toggleIbanVisibility(): void {
    this.showIban = !this.showIban;
  }

  // Normalizes IBAN input: strips spaces, uppercases
  onIbanInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const cleaned = input.value.replace(/\s+/g, "").toUpperCase();
    this.form.patchValue({ iban: cleaned }, { emitEvent: false });
  }

  onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.errorMessage = null;

    this.employeeService
      .updateEmployeeBankDetails(
        this.employeeBankDetail?.employee?.id,
        this.form.value,
      )
      .subscribe({
        next: () => {
          this.isSaving = false;
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.isSaving = false;
          this.errorMessage =
            error.message || "Something went wrong, please try again";
        },
      });
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }

  get bankName() {
    return this.form.get("bankName");
  }
  get accountNumber() {
    return this.form.get("accountNumber");
  }
  get iban() {
    return this.form.get("iban");
  }
  get branch() {
    return this.form.get("branch");
  }
}
