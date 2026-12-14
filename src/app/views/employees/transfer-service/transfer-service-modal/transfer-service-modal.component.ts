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
import { MatSelectChange, MatSelectModule } from "@angular/material/select";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Observable, startWith, map } from "rxjs";
import { Pagination } from "../../../../../app/model/company-service";
import { Employee } from "../../../../../app/model/employe";
import { Region } from "../../../../../app/model/region";
import { AuthService } from "../../../../../app/views/auth/auth.service";
import { CompanyManager } from "../../../../../app/views/companies/company.manager";
import { ReceiptModalComponent } from "../../../../../app/views/invoice/receipt-modal/receipt-modal.component";
import { RegionService } from "../../../../../app/views/regions/region.service";
import { EmployeeService } from "../../employee.service";

@Component({
  selector: "app-transfer-service-modal",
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
  templateUrl: "./transfer-service-modal.component.html",
  styleUrl: "./transfer-service-modal.component.scss",
})
export class TransferServiceModalComponent {
  readonly dialogRef = inject(MatDialogRef<ReceiptModalComponent>);

  employeeFilterForm: FormGroup;
  paymentMethods: string[] = ["Cash", "Cheque", "Online Transfer"];
  selectedPaymentMethod?: string | null = null;
  selectedEmployee?: Employee | null = null;
  fromEmployee?: Employee | null = null;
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
    return this.employeeFilterForm?.get("participantsInput") as FormControl;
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

  selectedServices: string[] = [];
  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private employeeService: EmployeeService,
    private companyManager: CompanyManager,
    private authService: AuthService,
    private regionService: RegionService
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.selectedServices = data?.services || [];
    this.fromEmployee = data.employee || null;
    this.employeeFilterForm = this.fb.group({
      employee: ["", Validators.required],
      regionInput: ["all"],
    });

    if (this.isSuperAdmin()) {
      this.loadRegions();
      this.getEmployeesBasedOnRegion(null);
    } else if (this.isAdmin()) {
      this.loadEmployees();
    }
  }

  onCancel() {
    this.dialogRef.close();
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

  loadEmployees() {
    this.isLoading = true;
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => {
        this.isLoading = false;
        this.employees = employees.data || [];
      },
      error: (error) => {
        this.isLoading = false;
      },
    });
  }

  onTransferServices() {
    if (this.selectedEmployee?.id) {
      this.isLoading = true;
      this.companyManager
        .transferServices(this.selectedServices, this.selectedEmployee?.id)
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
  }

  closeAlert() {
    this.alertMessage = null;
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
    const selectedValue = this.employeeFilterForm.get("regionInput")?.value;
    this.selectedEmployee = null;
    if (selectedValue && selectedValue === "all") {
      this.selectedRegions = [];
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.selectedRegions = [];
      this.selectedRegions?.push(selectedValue.id);
      this.getEmployeesBasedOnRegion(selectedValue.id);
    }
  }

  onEmployeeChange(event: MatSelectChange) {
    this.selectedEmployee = event.value;
  }

  getEmployeesBasedOnRegion(regionId: number | null) {
    this.isLoading = true;
    this.employeeService.getAllEmployeesBasedOnRegion(regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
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
