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
  FormBuilder,
  Validators,
  FormControl,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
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
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Employee } from "../../../../model/employe";
import { CompanyManager } from "../../../companies/company.manager";
import { EmployeeService } from "../../../employees/employee.service";
import { ReceiptModalComponent } from "../../../invoice/receipt-modal/receipt-modal.component";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { map, Observable, startWith } from "rxjs";
import { UserNotificationService } from "../../user-notification-service";
import { AuthService } from "../../../../../app/views/auth/auth.service";
import { RegionService } from "../../../../../app/views/regions/region.service";
import { Pagination } from "../../../../../app/model/company-service";
import { Region } from "../../../../../app/model/region";

@Component({
  selector: "app-employee-message-modal",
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
    MatDatepickerModule,
    MatProgressBarModule,
    NgbAlertModule,
  ],
  templateUrl: "./employee-message-modal.component.html",
  styleUrl: "./employee-message-modal.component.scss",
})
export class EmployeeMessageModalComponent {
  readonly dialogRef = inject(MatDialogRef<ReceiptModalComponent>);

  messageForm: FormGroup;
  paymentMethods: string[] = ["Cash", "Cheque", "Online Transfer"];
  selectedPaymentMethod?: string | null = null;
  selectedEmployee?: Employee | null = null;
  employees: Employee[] = [];

  isLoading = false;
  alertMessage: string | null = null;

  step: "form" | "success" = "form";

  messageSuccess = "Your message has been sent successfully.";
  selectedEmployees: Employee[] = [];
  autocompleteTrigger?: MatAutocompleteTrigger;
  @ViewChild("participantsInput")
  participantsInput?: ElementRef<HTMLInputElement>;

  get participantsInputControl(): FormControl {
    return this.messageForm?.get("participantsInput") as FormControl;
  }
  separatorKeysCodes: number[] = [ENTER, COMMA];

  filteredEmployees: Observable<Employee[]> = new Observable<Employee[]>();
  role: string | null = null;
  selectedRegions: number[] = [];

  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 99999,
  };

  regions: Region[] = [];
  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private employeeService: EmployeeService,
    private companyManager: CompanyManager,
    private notificationManager: UserNotificationService,
    private authService: AuthService,
    private regionService: RegionService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;

    this.messageForm = this.fb.group({
      message: ["", Validators.required],
      regionInput: ["all"],
      participantsInput: new FormControl({
        value: "",
        disabled: false,
      }),
    });

    this.filteredEmployees = this.participantsInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterEmployees(value)),
    );

    if (this.isSuperAdmin()) {
      this.loadRegions();
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.loadAdminsAndSuperAdmins();
    }
  }

  loadRegions() {
    this.isLoading = true;
    this.regionService.getRegions(this.regionPagination).subscribe({
      next: (regions) => {
        this.isLoading = false;
        this.regions = regions.data || [];
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  private _filterEmployees(value: string | Employee): Employee[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (
      typeof value === "object" &&
      value !== null &&
      "firstName" in value
    ) {
      filterValue = `${(value as Employee).firstName} ${
        (value as Employee).lastName
      }`.toLowerCase();
    } else {
      filterValue = "";
    }

    return this.employees.filter((employee) =>
      `${employee.firstName} ${employee.lastName}`
        .toLowerCase()
        .includes(filterValue),
    );
  }

  onCancel() {
    this.dialogRef.close();
  }

  loadEmployees() {
    this.isLoading = true;
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => {
        this.isLoading = false;
        this.employees = employees.data || [];
        this.filteredEmployees =
          this.participantsInputControl.valueChanges.pipe(
            startWith(""),
            map((value) => this._filterEmployees(value)),
          );
      },
      error: (error) => {
        this.isLoading = false;
      },
    });
  }

  loadAdminsAndSuperAdmins() {
    this.isLoading = true;
    this.employeeService
      .getEmployeesBasedOnRole([
        "superadmin",
        "admin",
        "restrictedadmin",
        "employee",
        "restrictedemployee",
        "accountingadmin",
        "proadmin",
        "hr&marketingadmin",
        "reviewadmin",
        "marketingadmin",
      ])
      .subscribe({
        next: (employees) => {
          this.isLoading = false;
          this.employees = employees.data || [];
          this.filteredEmployees =
            this.participantsInputControl.valueChanges.pipe(
              startWith(""),
              map((value) => this._filterEmployees(value)),
            );
        },
        error: (error) => {
          this.isLoading = false;
        },
      });
  }

  onSendMessage() {
    this.isLoading = true;
    let message = this.messageForm.get("message")?.value;
    let selectedEmployeeIds = this.selectedEmployees
      ?.map((employee: Employee) => employee.id)
      .filter((id): id is string => id !== undefined); // Filter out undefined values
    this.notificationManager
      .sendMessageToEmployee(selectedEmployeeIds, message) // Now it is definitely a string[].
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.dialogRef.close("Success");
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong, please try again later";
        },
      });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  removeEmployee(employee: Employee): void {
    const index = this.selectedEmployees.indexOf(employee);

    if (index >= 0) {
      this.selectedEmployees.splice(index, 1);
    }
  }

  selectEmployee(event: MatAutocompleteSelectedEvent): void {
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

    if (this.participantsInput && this.participantsInput.nativeElement) {
      this.participantsInputControl.setValue("");
      this.participantsInput.nativeElement.value = "";
      this.participantsInput?.nativeElement.blur();
      this.participantsInput?.nativeElement.focus();
    }
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() === "superadmin";
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin"
    );
  }

  onRegionChange() {
    const selectedValue = this.messageForm.get("regionInput")?.value;
    this.selectedEmployees = [];
    if (selectedValue && selectedValue === "all") {
      this.selectedRegions = [];
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.selectedRegions = [];
      this.selectedRegions?.push(selectedValue.id);
      this.getEmployeesBasedOnRegion(selectedValue.id);
    }
  }

  getEmployeesBasedOnRegion(regionId: number | null) {
    this.isLoading = true;
    this.employeeService.getAllEmployeesBasedOnRegion(regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.filteredEmployees =
          this.participantsInputControl.valueChanges.pipe(
            startWith(""),
            map((value) => this._filterEmployees(value)),
          );
        this.isLoading = false;
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.isLoading = false;
      },
    });
  }
}
