import {
  Component,
  inject,
  Inject,
  Optional,
  ElementRef,
  ViewChild,
} from "@angular/core";
import {
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import { MAT_DIALOG_DATA } from "@angular/material/dialog";
import {
  FormBuilder,
  FormGroup,
  Validators,
  FormControl,
} from "@angular/forms";
import { ReactiveFormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { User } from "../../../model/user";
import { MatFormField, MatSelectModule } from "@angular/material/select";
import {
  MatChip,
  MatChipInputEvent,
  MatChipsModule,
} from "@angular/material/chips";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { map, Observable, startWith } from "rxjs";
import { Company } from "../../../model/company";
import { CompanyManager } from "../../companies/company.manager";
import { MatProgressBar } from "@angular/material/progress-bar";
import { MatIconModule } from "@angular/material/icon";
import { AuthService } from "../../auth/auth.service";

@Component({
  selector: "app-user-modal",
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
  templateUrl: "./user-modal.component.html",
  styleUrls: ["./user-modal.component.scss"],
})
export class UserModalComponent {
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;

  readonly dialogRef = inject(MatDialogRef<UserModalComponent>);
  userForm: FormGroup;
  rolesForAdmin: string[] = [
    "Employee",
    "RestrictedEmployee",
    "User",
    "RestrictedUser",
    "Guest",
  ];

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
    "RestrictedUser",
    "Guest",
  ];

  roles = this.rolesForAdmin;

  private readonly SUPER_ADMIN = "superadmin";

  private readonly ADMIN_ROLES = [
    "admin",
    "restrictedadmin",
    "accountingadmin",
    "hr&marketingadmin",
    "proadmin",
    "reviewadmin",
    "restricteduser",
    "guest",
  ];

  private readonly EDITABLE_BY_ADMINS = [
    "user",
    "employee",
    "restrictedemployee",
    "restricteduser",
    "guest",
  ];

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedCompanies: Company[] = [];
  companies: Company[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();
  isLoading = false;
  alertMessage: string | null = null;

  get companyInputControl(): FormControl {
    return this.userForm.get("companyInput") as FormControl;
  }

  role: string | null = null;
  selectedUserRole: string | null = null;

  constructor(
    private fb: FormBuilder,
    private companyService: CompanyManager,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: User,
    private authService: AuthService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.selectedUserRole = this.data?.role?.toLowerCase() || null;

    this.userForm = this.fb.group({
      role: [
        {
          value: data.role ?? "",
          disabled: this.shouldDisableRoleEdit(),
        },
        Validators.required,
      ],
      companyInput: [""],
    });
    this.loadCompanies();
    if (this.role === "superadmin") {
      this.roles = this.rolesForSuperAdmin;
    }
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
    this.companyInputControl.markAsUntouched();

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
    const selectedUserRole = this.selectedUserRole?.toLowerCase() ?? "";

    if (currentUserRole === this.SUPER_ADMIN) {
      return false;
    }

    if (!this.ADMIN_ROLES.includes(currentUserRole)) {
      return true;
    }

    if (this.EDITABLE_BY_ADMINS.includes(selectedUserRole)) {
      return false;
    }

    return true;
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
