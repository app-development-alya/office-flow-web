import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { Component, Inject } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogModule,
} from "@angular/material/dialog";
import { Observable, of, startWith, map, forkJoin } from "rxjs";
import { Employee } from "../../../../model/employe";
import { EmployeeService } from "../../../employees/employee.service";
import { CompanyManager } from "../../company.manager";
import { ServiceReferral } from "../../../../model/service-referral";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTooltipModule } from "@angular/material/tooltip";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { CompanyService } from "src/app/model/company-service";
import { MatButtonToggleModule } from "@angular/material/button-toggle";

export interface ReferToDialogData {
  companyService: CompanyService;
  existingReferrals: ServiceReferral[];
}

@Component({
  selector: "app-refer-to-dialog",
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    MatProgressBarModule,
    MatCardModule,
    MatChipsModule,
    MatSelectModule,
    MatAutocompleteModule,
    NgbAlertModule,
    MatTooltipModule,
    MatDialogModule,
    FormsModule,
    MatButtonToggleModule,
  ],
  templateUrl: "./refer-to-dialog.component.html",
  styleUrl: "./refer-to-dialog.component.scss",
})
export class ReferToDialogComponent {
  employees: Employee[] = [];
  filteredEmployees: Observable<Employee[]> = of([]);
  employeeInputControl = new FormControl<string | Employee>("");

  selectedEmployee: Employee | null = null;
  originalEmployeeId?: string;
  employeeTouched = false;

  isLoading = false;
  alertMessage: string | null = null;
  alertType = "danger";
  separatorKeysCodes: number[] = [ENTER, COMMA];
  message = "";
  constructor(
    private dialogRef: MatDialogRef<ReferToDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ReferToDialogData,
    private employeeService: EmployeeService,
    private companyServiceService: CompanyManager,
  ) {
    const existing = data.existingReferrals[0];
    this.selectedEmployee = existing
      ? {
          id: existing.employeeId ?? "",
          firstName: existing.referToFirstName,
          lastName: existing.referToLastName,
        }
      : null;
    this.originalEmployeeId = this.selectedEmployee?.id;
    if (this.selectedEmployee) {
      this.employeeInputControl.setValue(this.selectedEmployee);
    }
    if (data.existingReferrals.length) {
      this.message = data.existingReferrals[0]?.message;
    }
  }

  ngOnInit() {
    this.loadEmployees();
  }

  loadEmployees() {
    this.isLoading = true;
    this.employeeService
      .getEmployeesBasedOnRole(["admin", "restrictedadmin", "superadmin"])
      .subscribe({
        next: (employees) => {
          this.isLoading = false;
          this.employees =
            employees.data?.filter((emp) => !emp.resignation) || [];

          this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
            startWith(""),
            map((value) => this._filterEmployees(value)),
          );
        },
        error: (error) => {
          this.isLoading = false;
          this.alertType = "danger";
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
        },
      });
  }

  private _filterEmployees(value: string | Employee | null): Employee[] {
    if (!value) return this.employees;
    const filterValue =
      typeof value === "string"
        ? value.toLowerCase()
        : `${value.firstName} ${value.lastName}`.toLowerCase();
    return this.employees.filter((emp) =>
      `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(filterValue),
    );
  }

  selectEmployee(event: MatAutocompleteSelectedEvent) {
    this.selectedEmployee = event.option.value;
    this.employeeTouched = true;
  }

  clearEmployee() {
    this.selectedEmployee = null;
    this.employeeInputControl.setValue("");
    this.employeeTouched = true;
  }

  isEmployeeSelected(employeeId: string): boolean {
    return this.selectedEmployee?.id === employeeId;
  }

  displayEmployee(employee: Employee | string | null): string {
    if (!employee || typeof employee === "string") return employee ?? "";
    return `${employee.firstName} ${employee.lastName}`;
  }
  onSave() {
    if (!this.selectedEmployee) {
      this.employeeTouched = true;
      this.alertType = "danger";
      this.alertMessage = "Please select an employee to refer to";
      return;
    }

    this.isLoading = true;
    this.companyServiceService
      .referService(
        this.data.companyService.id ?? "",
        [this.selectedEmployee.id ?? ""],
        this.message,
      )
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.onCancel();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertType = "danger";
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
        },
      });
  }

  onCancel() {
    this.dialogRef.close();
  }

  isFormInvalid(): boolean {
    return this.message.length <= 2 || this.selectedEmployee == null;
  }
}
