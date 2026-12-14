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
import { Company } from "../../../../../app/model/company";
import { User } from "../../../../../app/model/user";
import { AuthService } from "../../../../../app/views/auth/auth.service";
import { CompanyManager } from "../../../../../app/views/companies/company.manager";
import { UserModalComponent } from "../../user-modal/user-modal.component";
import { Consultancy } from "../../../../../app/model/consultancy";
import { ConsultancyService } from "../../../../../app/views/consultancies/consultancy-service";
import { Pagination } from "../../../../../app/model/company-service";

@Component({
  selector: "app-external-user-modal",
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
  templateUrl: "./external-user-modal.component.html",
  styleUrl: "./external-user-modal.component.scss",
})
export class ExternalUserModalComponent {
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;

  readonly dialogRef = inject(MatDialogRef<UserModalComponent>);
  userForm: FormGroup;
  rolesForAdmin: string[] = ["User", "Consultant", "RestrictedUser", "Guest"];

  rolesForSuperAdmin: string[] = [
    "AccountingAdmin",
    "Admin",
    "Employee",
    "HR&MarketingAdmin",
    "MarketingAdmin",
    "PROAdmin",
    "RestrictedAdmin",
    "RestrictedEmployee",
    "SuperAdmin",
    "ReviewAdmin",
    "User",
    "Consultant",
    "RestrictedUser",
    "Guest",
  ];

  roles = this.rolesForAdmin;
  user?: User;

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedCompanies: Company[] = [];
  companies: Company[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();
  isLoading = false;
  alertMessage: string | null = null;

  get companyInputControl(): FormControl {
    return this.userForm.get("companyInput") as FormControl;
  }

  consultancies: Consultancy[] = [];
  selectedConsultancy: Consultancy | null = null;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 9999,
  };

  role: string | null = null;
  selectedUserRole: string | null = null;

  constructor(
    private fb: FormBuilder,
    private companyService: CompanyManager,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: User,
    private authService: AuthService,
    private consultancyService: ConsultancyService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.selectedUserRole = this.data?.role?.toLowerCase() || null;
    this.user = this.data;

    this.userForm = this.fb.group({
      role: [
        { value: data.role ?? "", disabled: this.shouldDisableRoleEdit() },
        Validators.required,
      ],
      companyInput: [""],
    });
    this.loadCompanies();
    if (this.role === "superadmin") {
      this.roles = this.rolesForSuperAdmin;
    }
    this.loadConsultancies();
  }

  ngOnInit(): void {}

  loadCompanies() {
    this.isLoading = true;
    this.companyService.getAllCompanies().subscribe({
      next: (companies) => {
        this.isLoading = false;
        this.companies = companies.data || [];
        this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filter(value)),
        );

        this.selectedCompanies = this.companies.filter(
          (company) => this.data.companies?.includes(company.id ?? ""), // Ensure 'id' is the property that holds the company ID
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

  loadConsultancies() {
    this.isLoading = true;
    this.consultancyService.getConsultancies(this.pagination).subscribe({
      // adjust if paginated
      next: (response) => {
        this.isLoading = false;
        this.consultancies = response.data || [];

        // Pre-select if editing existing Consultant
        if (this.user?.consultancyId) {
          this.selectedConsultancy =
            this.consultancies.find((c) => c.id === this.data.consultancyId) ||
            null;
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.alertMessage = "Failed to load consultancies";
      },
    });
  }

  private _filter(value: string | Company): Company[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as Company).name.toLowerCase();
    } else {
      filterValue = "";
    }

    return this.companies.filter((company) =>
      company.name?.toLowerCase().includes(filterValue),
    );
  }

  removeCompany(company: Company): void {
    const index = this.selectedCompanies.indexOf(company);

    if (index >= 0) {
      this.selectedCompanies.splice(index, 1);
    }
  }

  selectCompany(event: MatAutocompleteSelectedEvent): void {
    const selectedCompany = this.companies.find(
      (company) => company.name.trim() === event.option.viewValue.trim(),
    );

    if (selectedCompany && !this.selectedCompanies.includes(selectedCompany)) {
      this.selectedCompanies.push(selectedCompany);
    }

    this.companyInputControl.setValue("");
    this.companyInput?.nativeElement.blur();

    this.companyInputControl.markAsUntouched(); // helps with validation

    // Force clear visually & give focus back for next entry
    if (this.companyInput) {
      this.companyInput.nativeElement.value = "";
      this.companyInput.nativeElement.focus();
    }

    event.option.deselect();
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    this.dialogRef.close({
      role: this.userForm.value.role ?? this.data.role,
      companies: this.selectedCompanies,
      consultancyId: this.selectedConsultancy?.id || null,
    });
  }

  moveLabelUpIfNeeded() {
    const inputControl = this.companyInputControl;
    if (this.selectedCompanies.length > 0) {
      this.companyInputControl.setValue(inputControl.value);
      this.companyInputControl.updateValueAndValidity();
    }
  }

  private shouldDisableRoleEdit(): boolean {
    const currentUserRole = this.role?.toLowerCase() ?? "";
    const canEditRoles = ["superadmin", "admin", "restrictedadmin"];
    if (!canEditRoles.includes(currentUserRole)) {
      return true;
    }
    if (
      (currentUserRole === "admin" || currentUserRole === "restrictedadmin") &&
      this.selectedUserRole === "superadmin"
    ) {
      return true;
    }
    return false;
  }

  formatRole(role: string): string {
    return (
      role
        // Handle special cases first
        .replace("HR&Marketing", "HR & Marketing")
        .replace("PRO", "PRO ") // 👈 ensures PROAdmin → PRO Admin

        // Add space between lowercase → uppercase (EmployeeAdmin → Employee Admin)
        .replace(/([a-z])([A-Z])/g, "$1 $2")

        // Add space between ALL CAPS → Capitalized (PROAdmin → PRO Admin)
        .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")

        .trim()
    );
  }
}
