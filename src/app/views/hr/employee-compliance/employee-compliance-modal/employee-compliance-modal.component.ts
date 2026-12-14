import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule } from "@angular/common";
import { Component, inject, Inject, Optional } from "@angular/core";
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  FormBuilder,
  Validators,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatCard } from "@angular/material/card";
import { MatChipsModule } from "@angular/material/chips";
import {
  MatDatepicker,
  MatDatepickerModule,
} from "@angular/material/datepicker";
import {
  MatDialogActions,
  MatDialogClose,
  MatDialogTitle,
  MatDialogContent,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { Employee, EmployeeCompliance } from "../../../../model/employe";
import { EmployeeModalComponent } from "../../../../views/employees/employee-modal-component/employee-modal-component";
import { AuthService } from "../../../auth/auth.service";

@Component({
  selector: "app-employee-compliance-modal",
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogActions,
    MatDialogTitle,
    MatDialogContent,
    MatInputModule,
    ReactiveFormsModule,
    CommonModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatCard,
    MatDatepickerModule,
  ],
  templateUrl: "./employee-compliance-modal.component.html",
  styleUrl: "./employee-compliance-modal.component.scss",
})
export class EmployeeComplianceModalComponent {
  readonly dialogRef = inject(MatDialogRef<EmployeeModalComponent>);
  employeeCompliance?: EmployeeCompliance;
  employeeForm: FormGroup;

  isLoading = false;
  alertMessage: string | null = null;
  role: string | null = null;
  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: EmployeeCompliance,
    private authService: AuthService,
  ) {
    this.employeeCompliance = data;
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeForm = this.fb.group({
      contractStartDate: [
        new Date(this.employeeCompliance?.compliance?.contractStartDate ?? ""),
      ],
      contractEndDate: [
        new Date(this.employeeCompliance?.compliance?.contractEndDate ?? ""),
      ],
      visaStartDate: [
        new Date(this.employeeCompliance?.compliance?.visaStartDate ?? ""),
      ],
      visaEndDate: [
        new Date(this.employeeCompliance?.compliance?.visaEndDate ?? ""),
      ],
      iloeStartDate: [
        new Date(this.employeeCompliance?.compliance?.iloeStartDate ?? ""),
      ],
      iloeEndDate: [
        new Date(this.employeeCompliance?.compliance?.iloeEndDate ?? ""),
      ],
      joiningDate: [
        new Date(this.employeeCompliance?.compliance?.joiningDate ?? ""),
      ],
    });
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    this.employeeCompliance = {
      employee: { ...this.employeeCompliance?.employee },
      compliance: { ...this.employeeForm.value },
    };

    this.dialogRef.close(this.employeeCompliance);
  }

  compareContractStartAndEndDates() {
    const startDate = this.employeeForm.get("contractStartDate")?.value;
    const endDate = this.employeeForm.get("contractEndDate")?.value;

    let isStartAndEndDateValid =
      !startDate || !endDate || new Date(startDate) <= new Date(endDate);

    if (!isStartAndEndDateValid) {
      this.employeeForm
        .get("contractStartDate")
        ?.setErrors({ dateInvalid: true });
      this.employeeForm
        .get("contractEndDate")
        ?.setErrors({ dateInvalid: true });
    } else {
      this.employeeForm.get("contractStartDate")?.setErrors(null);
      this.employeeForm.get("contractEndDate")?.setErrors(null);
    }
  }

  compareVisaStartAndEndDates() {
    const startDate = this.employeeForm.get("visaStartDate")?.value;
    const endDate = this.employeeForm.get("visaEndDate")?.value;

    let isStartAndEndDateValid =
      !startDate || !endDate || new Date(startDate) <= new Date(endDate);

    if (!isStartAndEndDateValid) {
      this.employeeForm.get("visaStartDate")?.setErrors({ dateInvalid: true });
      this.employeeForm.get("visaEndDate")?.setErrors({ dateInvalid: true });
    } else {
      this.employeeForm.get("visaStartDate")?.setErrors(null);
      this.employeeForm.get("visaEndDate")?.setErrors(null);
    }
  }

  compareILOEStartAndEndDates() {
    const startDate = this.employeeForm.get("iloeStartDate")?.value;
    const endDate = this.employeeForm.get("iloeEndDate")?.value;

    let isStartAndEndDateValid =
      !startDate || !endDate || new Date(startDate) <= new Date(endDate);

    if (!isStartAndEndDateValid) {
      this.employeeForm.get("iloeStartDate")?.setErrors({ dateInvalid: true });
      this.employeeForm.get("iloeEndDate")?.setErrors({ dateInvalid: true });
    } else {
      this.employeeForm.get("iloeStartDate")?.setErrors(null);
      this.employeeForm.get("iloeEndDate")?.setErrors(null);
    }
  }

  isSuperAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin"
    );
  }

  isMarketingAdmin(): boolean {
    return this.role?.toLowerCase() === "marketingadmin";
  }
}
