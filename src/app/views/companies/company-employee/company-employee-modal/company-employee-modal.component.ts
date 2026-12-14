import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule } from "@angular/common";
import {
  Component,
  ElementRef,
  inject,
  Inject,
  Optional,
  ViewChild,
} from "@angular/core";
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
import { MatChipsModule } from "@angular/material/chips";
import {
  MatDialogActions,
  MatDialogTitle,
  MatDialogContent,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBar } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { Observable, startWith, map } from "rxjs";
import { Company } from "../../../../model/company";
import { User } from "../../../../model/user";
import { AuthService } from "../../../auth/auth.service";
import { UserModalComponent } from "../../../users/user-modal/user-modal.component";
import { CompanyManager } from "../../company.manager";
import { CompanyEmployee, Employee } from "../../../../model/employe";
import { EmployeeService } from "../../../employees/employee.service";

@Component({
  selector: "app-company-employee-modal",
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
    MatAutocompleteModule,
    MatProgressBar,
    MatIconModule,
  ],
  templateUrl: "./company-employee-modal.component.html",
  styleUrl: "./company-employee-modal.component.scss",
})
export class CompanyEmployeeModalComponent {
  @ViewChild("accountManagerInput")
  accountManagerInput?: ElementRef<HTMLInputElement>;

  readonly dialogRef = inject(MatDialogRef<UserModalComponent>);
  companyForm: FormGroup;

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedEmployees: Employee[] = [];
  employees: Employee[] = [];
  filteredEmployees: Observable<Employee[]> = new Observable<Employee[]>();
  isLoading = false;
  alertMessage: string | null = null;

  get accountManagerInputControl(): FormControl {
    return this.companyForm.get("accountManagerInput") as FormControl;
  }

  constructor(
    private fb: FormBuilder,
    private companyService: CompanyManager,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: CompanyEmployee,
    private authService: AuthService,
    private employeeService: EmployeeService,
  ) {
    this.companyForm = this.fb.group({
      accountManagerInput: [""],
    });
    this.loadEmployees();
  }

  ngOnInit(): void {}

  loadEmployees() {
    this.isLoading = true;
    this.employeeService.getAllEmployeesForAdminWithoutRestriction().subscribe({
      next: (companies) => {
        this.isLoading = false;
        this.employees = companies.data || [];
        this.filteredEmployees =
          this.accountManagerInputControl.valueChanges.pipe(
            startWith(""),
            map((value) => this._filter(value)),
          );

        const accountManagerIds = new Set(
          this.data.accountManagers
            ?.map((emp) => emp.id)
            .filter((id): id is string => !!id) ?? [],
        );

        this.selectedEmployees = this.employees.filter(
          (employee) =>
            employee.id !== undefined && accountManagerIds.has(employee.id),
        );
        this.moveLabelUpIfNeeded();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
      },
    });
  }

  private _filter(value: string | Employee): Employee[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (
      typeof value === "object" &&
      value !== null &&
      "firstName" in value
    ) {
      filterValue = (value as Employee).firstName?.toLowerCase() ?? "";
    } else {
      filterValue = "";
    }

    return this.employees.filter((employee) =>
      employee.firstName?.toLowerCase().includes(filterValue),
    );
  }

  removeEmployee(employee: Employee): void {
    const index = this.selectedEmployees.indexOf(employee);

    if (index >= 0) {
      this.selectedEmployees.splice(index, 1);
    }
  }

  selectCompany(event: MatAutocompleteSelectedEvent): void {
    const selectedEmployee = this.employees.find(
      (employee) =>
        `${employee.firstName} ${employee.lastName}`.trim() ===
        event.option.viewValue.trim(),
    );

    if (
      selectedEmployee &&
      !this.selectedEmployees.includes(selectedEmployee)
    ) {
      this.selectedEmployees.push(selectedEmployee);
    }

    setTimeout(() => {
      this.accountManagerInputControl.setValue("");
      this.accountManagerInputControl.markAsPristine();
      this.accountManagerInputControl.markAsUntouched();

      if (this.accountManagerInput) {
        this.accountManagerInput.nativeElement.value = "";
        this.accountManagerInput.nativeElement.blur();
      }
    });

    event.option.deselect();
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    this.dialogRef.close({
      accountManagers: this.selectedEmployees,
    });
  }

  moveLabelUpIfNeeded() {
    const inputControl = this.accountManagerInputControl;
    if (this.selectedEmployees.length > 0) {
      this.accountManagerInputControl.setValue(inputControl.value);
      this.accountManagerInputControl.updateValueAndValidity();
    }
  }
}
