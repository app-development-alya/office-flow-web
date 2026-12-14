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
  MatAutocompleteTrigger,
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
import { CompanyManager } from "../../../companies/company.manager";
import { UserModalComponent } from "../../../users/user-modal/user-modal.component";
import {
  ServiceRequest,
  toServiceRequestBody,
} from "../../../../model/service-request";
import { EmployeeService } from "../../../employees/employee.service";
import { Employee } from "../../../../model/employe";
import { ServiceRequestManager } from "../service-request-manger";

@Component({
  selector: "app-service-request-modal",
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
  templateUrl: "./service-request-modal.component.html",
  styleUrl: "./service-request-modal.component.scss",
})
export class ServiceRequestModalComponent {
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("autoTrigger") autoTrigger?: MatAutocompleteTrigger;
  readonly dialogRef = inject(MatDialogRef<UserModalComponent>);
  serviceForm: FormGroup;

  isLoading = false;
  alertMessage: string | null = null;

  employees: Employee[] = [];

  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];

  get companyInputControl(): FormControl {
    return this.serviceForm?.get("companyInput") as FormControl;
  }

  companies: Company[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();

  constructor(
    private fb: FormBuilder,
    private companyService: CompanyManager,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: ServiceRequest,
    private authService: AuthService,
    private employeeService: EmployeeService,
    private serviceRequestManager: ServiceRequestManager,
    private companyManager: CompanyManager
  ) {
    this.serviceForm = this.fb.group({
      status: [data.status || 0, [Validators.required]],
      employee: [null],
      company: [null, [Validators.required]], // ← add required if needed
      companyInput: [""],
    });
  }

  ngOnInit(): void {
    this.loadEmployees();
    this.loadCompanies(); // ← call here
    this.setupCompanyAutocomplete();
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    if (this.serviceForm.invalid) return;

    const formValue = this.serviceForm.value;
    const status = formValue.status;

    this.data.employee = formValue.employee;

    const shouldSendCompanyId = !this.data.companyId;
    if (shouldSendCompanyId && formValue.company?.id) {
      this.data.companyId = formValue.company.id;
    }

    const body = toServiceRequestBody(this.data);
    const id = this.data.id ?? "";

    if (status === 1) {
      this.serviceRequestManager.createService(body, id).subscribe({
        next: (response) => {
          this.dialogRef.close(response.companyService);
        },
        error: (err) => {
          this.alertMessage = err.message || "Something went wrong...";
        },
      });
    } else {
      this.serviceRequestManager
        .updateStatus(
          status,
          id,
          shouldSendCompanyId ? this.data.companyId : undefined
        )
        .subscribe({
          next: () => {
            this.dialogRef.close(true); // or close with some data if needed
          },
          error: (err) => {
            this.alertMessage = err.message || "Something went wrong...";
          },
        });
    }
  }

  loadEmployees() {
    this.employeeService.getAllEmployeesForAdminWithoutRestriction().subscribe({
      next: (employees) => {
        this.employees =
          employees.data?.filter((emp) => !emp.resignation) || [];
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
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

  loadCompanies() {
    this.companyManager.getAllCompanies().subscribe({
      next: (companies) => {
        this.companies = companies.data || [];
        if (this.data?.companyId) {
          const selectedCompany = this.companies.find(
            (c) => c.id === this.data.companyId
          );
          if (selectedCompany) {
            this.serviceForm.patchValue({
              company: selectedCompany,
              companyInput: selectedCompany,
            });
            setTimeout(() => {
              this.companyInput?.nativeElement.blur();
              this.autoTrigger?.closePanel();
            }, 0);
          }
        }
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
      },
    });
  }

  private setupCompanyAutocomplete() {
    this.filteredCompanies = this.serviceForm
      .get("companyInput")!
      .valueChanges.pipe(
        startWith(""),
        map((value) => {
          const search = typeof value === "string" ? value : value?.name || "";
          return this._filterCompanies(search);
        })
      );
  }

  private _filterCompanies(value: string): Company[] {
    if (!value) return this.companies.slice(0, 50); // show first 50 if empty

    const filterValue = value.toLowerCase();
    return this.companies.filter((company) =>
      (company.name || "").toLowerCase().includes(filterValue)
    );
  }

  displayCompany(company: Company | null): string {
    return company ? company.name || "Unnamed Company" : "";
  }

  onCompanySelected(event: MatAutocompleteSelectedEvent) {
    const selectedCompany = event.option.value as Company;
    this.serviceForm.patchValue({
      company: selectedCompany,
      companyInput: selectedCompany,
    });
    this.companyInput?.nativeElement.blur();
  }
}
