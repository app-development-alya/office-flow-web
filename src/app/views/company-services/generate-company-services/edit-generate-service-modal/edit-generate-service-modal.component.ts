import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule } from "@angular/common";
import { Component, ElementRef, inject, Inject, Optional } from "@angular/core";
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
import { MatDatepickerModule } from "@angular/material/datepicker";
import {
  MatDialogActions,
  MatDialogTitle,
  MatDialogContent,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { CompanyService } from "../../../../model/company-service";
import { Employee } from "../../../../model/employe";
import { CompanyManager } from "../../../companies/company.manager";
import { EmployeeService } from "../../../employees/employee.service";

@Component({
  selector: "app-edit-generate-service-modal",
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
    NgbAlertModule,
    MatDatepickerModule,
  ],
  templateUrl: "./edit-generate-service-modal.component.html",
  styleUrl: "./edit-generate-service-modal.component.scss",
})
export class EditGenerateServiceModalComponent {
  readonly dialogRef = inject(MatDialogRef<EditGenerateServiceModalComponent>);
  employeeSearchInput?: ElementRef<HTMLInputElement>;
  companyService?: CompanyService;
  serviceForm: FormGroup;
  isLoading = false;
  alertMessage: string | null = null;
  filteredEmployeeList: Employee[] = [];
  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];
  employees: Employee[] = [];
  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: CompanyService,
    private companyManager: CompanyManager,
    private employeeService: EmployeeService,
  ) {
    this.companyService = data;

    let staffAllocatedHours = this.companyService?.staffAllocatedHours;
    this.serviceForm = this.fb.group({
      id: [this.companyService?.id],
      staffAllocatedHours: [
        staffAllocatedHours,
        [Validators.pattern("^([0-9]+h)?([0-9]+m)?$")],
      ],
      employee: [null],
    });
  }

  ngOnInit() {
    this.loadEmployees();
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    this.updateCompany();
  }

  updateCompany() {
    const staffAllocatedHours = this.serviceForm.get(
      "staffAllocatedHours",
    )?.value;
    const employee = this.serviceForm.get("employee")?.value;
    this.isLoading = true;
    if (this.companyService != undefined) {
      this.companyService.staffAllocatedHours = staffAllocatedHours;
      this.companyService.employee = employee;
      this.dialogRef.close(this.companyService);
      // this.companyManager.updateCompanyService(this.companyService).subscribe({
      //   next: () => {

      //     this.isLoading = false;
      //   },
      //   error: (error) => {
      //     this.isLoading = false;
      //     this.alertMessage =
      //       error.message || "Something went wrong, please try again.";
      //   },
      // });
    }
  }

  closeAlert() {
    this.alertMessage = null;
  }

  onEmployeeSearch(event: Event): void {
    const input = (event.target as HTMLInputElement).value.toLowerCase();
    this.filteredEmployeeList = this.employees.filter((emp) =>
      `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(input),
    );
  }

  onEmployeeDropdownOpen(isOpen: boolean): void {
    setTimeout(() => {
      if (this.employeeSearchInput) {
        this.employeeSearchInput.nativeElement.value = "";
        this.employeeSearchInput.nativeElement.focus();
      }
    });
    if (isOpen) {
      this.filteredEmployeeList = [...this.employees];
    }
  }

  getInitials(firstName?: string, lastName?: string): string {
    const f = firstName?.[0]?.toUpperCase() ?? "";
    const l = lastName?.[0]?.toUpperCase() ?? "";
    return f + l;
  }

  getBgColor(employeeId: string): string {
    const index = Math.abs(this.hashCode(employeeId)) % this.colors.length;
    return this.colors[index];
  }

  getTextColor(bgColor: string): string {
    const r = parseInt(bgColor.substr(1, 2), 16);
    const g = parseInt(bgColor.substr(3, 2), 16);
    const b = parseInt(bgColor.substr(5, 2), 16);

    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 125 ? "black" : "white";
  }

  hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return hash;
  }

  loadEmployees() {
    this.employeeService.getAllEmployeesForAdminWithoutRestriction().subscribe({
      next: (employees) => {
        this.employees =
          employees.data?.filter((emp) => !emp.resignation) || [];
        this.filteredEmployeeList = [...this.employees];
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }
}
