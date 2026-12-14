import { Component, ElementRef, inject, ViewChild } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { MatTableModule } from "@angular/material/table";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { UserService } from "./user.service";
import { UserModalComponent } from "./user-modal/user-modal.component";
import { User } from "../../model/user";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatIconModule } from "@angular/material/icon";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import {
  MatFormField,
  MatFormFieldModule,
  MatLabel,
} from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";
import { Company } from "../../model/company";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { Pagination } from "../../model/company-service";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from "@angular/forms";
import { AuthService } from "../auth/auth.service";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { map, Observable, startWith } from "rxjs";
import { MatSelectModule } from "@angular/material/select";
import { MatChipsModule } from "@angular/material/chips";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { MatExpansionModule } from "@angular/material/expansion";

@Component({
  selector: "app-users",
  standalone: true,
  imports: [
    MatTableModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatProgressBarModule,
    MatIconModule,
    MatButtonModule,
    CommonModule,
    MatFormFieldModule,
    MatFormField,
    MatLabel,
    MatInputModule,
    MatPaginatorModule,
    MatSelectModule,
    MatAutocompleteModule,
    ReactiveFormsModule,
    MatChipsModule,
    MatExpansionModule,
    FormsModule,
  ],
  templateUrl: "./users.component.html",
  styleUrls: ["./users.component.scss"],
})
export class UsersComponent {
  @ViewChild("roleInput") roleInput?: ElementRef<HTMLInputElement>;
  dialog = inject(MatDialog);
  displayedColumns: string[] = ["avatar", "email", "phone", "actions"];
  dataSource: User[] = [];
  isLoading = false;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 25,
  };
  pageIndex = 0;
  searchTerm?: string;

  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];

  filterForm: FormGroup;
  isFilterPanelOpen = false;

  rolesForAdmin: string[] = [
    "AccountingAdmin",
    "Admin",
    "Employee",
    "HR&MarketingAdmin",
    "PROAdmin",
    "RestrictedAdmin",
    "RestrictedEmployee",
  ];

  rolesForSuperAdmin: string[] = [
    "AccountingAdmin",
    "Admin",
    "Employee",
    "HR&MarketingAdmin",
    "PROAdmin",
    "RestrictedAdmin",
    "RestrictedEmployee",
    "SuperAdmin",
    "ReviewAdmin",
  ];

  roles = this.rolesForAdmin;
  selectedRoles: string[] = [];

  get rolesInputControl(): FormControl {
    return this.filterForm?.get("rolesInput") as FormControl;
  }

  filteredRoles: Observable<string[]> = new Observable<string[]>();
  separatorKeysCodes: number[] = [ENTER, COMMA];
  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  isSidebarOpen: boolean = false;
  constructor(
    private userService: UserService,
    private fb: FormBuilder,
    private authService: AuthService,
  ) {
    this.displayedColumns = this.showRoleColumnIfNeeded()
      ? ["avatar", "email", "phone", "role", "actions"]
      : ["avatar", "email", "phone", "actions"];
    this.filterForm = this.fb.group({
      rolesInput: [""],
    });
    let role = authService.getUser()?.role?.toLowerCase();
    if (role === "superadmin") {
      this.roles = this.rolesForSuperAdmin;
    }
    this.loadUsers();
    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
  }

  ngOnInit(): void {
    this.filteredRoles = this.rolesInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterRoles(value)),
    );
  }

  loadUsers() {
    if (!this.isLoading) {
      this.isLoading = true;
    }
    this.userService
      .getInternalUsers(this.pagination, this.searchTerm, this.selectedRoles)
      .subscribe({
        next: (users) => {
          this.isLoading = false;
          this.dataSource = users.data || [];
          this.pagination = users.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
        },
        error: (err) => {
          this.isLoading = false;
          console.error("Error fetching users", err);
        },
      });
  }

  onOpenModal(event: Event, user: User) {
    event.stopImmediatePropagation();
    const dialogRef = this.dialog.open(UserModalComponent, {
      width: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: user,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        let role = result.role;
        user.role = role;
        let companies: Company[] = result.companies;
        // Filter out undefined ids
        let companyIds: string[] = companies
          .map((company) => company.id)
          .filter((id): id is string => id !== undefined);
        user.companies = companyIds;
        this.updateUser(user);
      }
    });
  }

  updateUser(user: User) {
    this.isLoading = true;
    this.userService.updateUser(user).subscribe({
      next: () => {
        this.dataSource = this.dataSource.map((u) =>
          u.id === user.id ? { ...u, ...user } : u,
        );

        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        console.error("Error updating user", err);
      },
    });
  }

  deleteUser(event: Event, user: User) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(user);
  }

  applySearchFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();
    this.searchTerm = filterValue;

    if (this.searchTerm.length > 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadUsers();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadUsers();
    }
  }

  applyFilter() {
    this.loadUsers();
  }

  openConfirmDialog(user: User): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete  ${user.firstName}  ${user.lastName}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.userService.deleteUser(user.id ?? "").subscribe({
          next: () => {
            this.dataSource = this.dataSource.filter((u) => u.id !== user.id);
            this.isLoading = false;
          },
          error: (err) => {
            this.isLoading = false;
            console.error("Error deleting user", err);
          },
        });
      }
    });
  }

  onPageChange(event?: PageEvent) {
    if (event) {
      if (this.pagination.pageSize !== event.pageSize) {
        this.pagination.pageSize = event.pageSize;
        this.pagination.currentPage = 1;
        this.pageIndex = 0;
      } else {
        this.pagination.currentPage = (event.pageIndex || 0) + 1;
        this.pageIndex = event.pageIndex || 0;
      }
      this.loadUsers();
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

  private _filterRoles(value: string | null): string[] {
    const filterValue = (value || "").toLowerCase();

    return this.roles.filter((role) =>
      role.toLowerCase().includes(filterValue),
    );
  }

  selectRole(event: MatAutocompleteSelectedEvent): void {
    const selectedRole = event.option.value as string; // ✅ always correct

    if (selectedRole && !this.selectedRoles.includes(selectedRole)) {
      this.selectedRoles.push(selectedRole);
    }

    this.rolesInputControl.setValue("");

    if (this.roleInput?.nativeElement) {
      this.roleInput.nativeElement.value = "";
      this.roleInput.nativeElement.blur();
      this.roleInput.nativeElement.focus();
    }

    event.option.deselect(); // optional but keeps UX clean
  }

  removeRole(role: string): void {
    const index = this.selectedRoles.indexOf(role);
    if (index >= 0) {
      this.selectedRoles.splice(index, 1);
    }
  }

  togglePanel() {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
  }

  isFilterChanged(): boolean {
    return false;
  }

  clearFilterAndGetFetchUsers() {
    this.selectedRoles = [];
    this.searchTerm = "";
    this.loadUsers();
  }

  showRoleColumnIfNeeded() {
    return ["admin", "superadmin"].includes(
      this.authService.getUser()?.role?.toLowerCase() ?? "",
    );
  }

  formatRole(role?: string | undefined): string {
    return (
      role
        // Handle special cases first
        ?.replace("HR&Marketing", "HR & Marketing")
        ?.replace("PRO", "PRO ") // 👈 ensures PROAdmin → PRO Admin

        // Add space between lowercase → uppercase (EmployeeAdmin → Employee Admin)
        ?.replace(/([a-z])([A-Z])/g, "$1 $2")

        // Add space between ALL CAPS → Capitalized (PROAdmin → PRO Admin)
        ?.replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")

        ?.trim() ?? ""
    );
  }

  trackById = (_: number, row: any) => row?.id ?? row;
}
