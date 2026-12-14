import { Component, ChangeDetectorRef, inject, OnInit } from "@angular/core";
import { Employee } from "../../model/employe";
import { EmployeeService } from "./employee.service";
import { EmployeeModalComponent } from "./employee-modal-component/employee-modal-component";
import { MatDialog } from "@angular/material/dialog";
import { MatTableModule } from "@angular/material/table";
import { MatButton, MatIconButton } from "@angular/material/button";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatInputModule } from "@angular/material/input";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { CommonModule, NgIf } from "@angular/common";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";
import { Pagination } from "../../model/company-service";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { Observable, startWith, map } from "rxjs";
import { Region } from "../../model/region";
import { RegionService } from "../regions/region.service";
import { MatChipsModule } from "@angular/material/chips";
import { Country, COUNTRIES } from "../../model/country";
import { MatSlideToggle } from "@angular/material/slide-toggle";
import { formatDate } from "../../common/date.format";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { Router } from "@angular/router";
import { AuthService } from "../auth/auth.service";

@Component({
  selector: "app-employees",
  templateUrl: "./employees.component.html",
  styleUrls: ["./employees.component.scss"],
  standalone: true,
  imports: [
    MatTableModule,
    MatButton,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatExpansionModule,
    MatFormField,
    MatLabel,
    MatInputModule,
    NgbAlertModule,
    MatProgressBarModule,
    MatIcon,
    NgIf,
    MatSelectModule,
    CommonModule,
    ReactiveFormsModule,
    MatPaginatorModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatSlideToggle,
    MatDatepickerModule,
    MatIconButton,
  ],
})
export class EmployeesComponent implements OnInit {
  employeeForm!: FormGroup;
  dialog = inject(MatDialog);
  panelOpenState = false;
  displayedColumns: string[] = [
    "avatar",
    "email",
    "phone",
    "designation",
    "status",
    "actions",
  ];

  dataSource: Employee[] = [];

  isLoading = false;
  alertMessage: string | null = null; // Property to store alert message
  designations: string[] = [
    "Auditor",
    "Accounts Manager",
    "Accountant",
    "Business Development Officer",
    "Business Setup Consultant",
    "Partner",
    "Senior Auditor",
    "Software Developer",
  ];

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 25,
  };
  pageIndex = 0;
  searchTerm?: string;

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedRegions: Region[] = [];
  get regionInputControl(): FormControl {
    return this.employeeForm.get("regionInput") as FormControl;
  }
  filteredRegions: Observable<Region[]> = new Observable<Region[]>();
  regions: Region[] = [];
  countries: Country[] = COUNTRIES;
  showResignedEmployees = false;

  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];

  minDate = new Date(1950, 0, 1);
  maxDate = new Date();
  role: string | null = null;
  constructor(
    private fb: FormBuilder,
    private changeDetectorRef: ChangeDetectorRef,
    private employeeService: EmployeeService,
    private regionService: RegionService,
    private router: Router,
    private authService: AuthService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.maxDate.setFullYear(this.maxDate.getFullYear() - 18);
    this.loadEmployees();
    this.loadRegions();
    this.employeeForm = this.fb.group({
      firstName: ["", Validators.required],
      lastName: ["", Validators.required],
      email: ["", [Validators.required, this.validateEmails.bind(this)]],
      countryCode: ["+971", Validators.required],
      phoneNumber: ["+971", Validators.required],
      designation: ["", Validators.required],
      regionInput: ["", Validators.required],
      birthday: [null],
    });
  }

  ngOnInit() {
    this.employeeForm
      .get("countryCode")
      ?.valueChanges.subscribe((selectedCode) => {
        const phoneControl = this.employeeForm.get("phoneNumber");
        if (!phoneControl) return;

        const phoneValue = phoneControl.value || "";

        // Check if phone number already starts with the country code
        if (!phoneValue.startsWith(selectedCode)) {
          phoneControl.setValue(`${selectedCode}`);
        }
      });
  }

  loadEmployees() {
    this.isLoading = true;
    this.employeeService
      .getEmployees(
        this.pagination,
        this.searchTerm,
        this.showResignedEmployees,
      )
      .subscribe({
        next: (employees) => {
          this.isLoading = false;
          this.dataSource = employees.data || [];
          this.pagination = employees.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.changeDetectorRef.detectChanges();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
  }

  addEmployee() {
    this.isLoading = true;
    this.alertMessage = null;
    const newEmployee = this.employeeForm.value;
    newEmployee.regions = this.selectedRegions;
    newEmployee.phoneNumber = this.employeeForm.value.phoneNumber.replace(
      /\s+/g,
      "",
    );

    const selectedDate = this.employeeForm.get("birthday")?.value;
    const formattedBirthday = formatDate(selectedDate);
    newEmployee.birthday = formattedBirthday;
    this.employeeService.addEmployee(newEmployee).subscribe({
      next: (response) => {
        newEmployee.id = response.employee.id;
        // this.dataSource = [newEmployee, ...this.dataSource];
        this.panelOpenState = !this.panelOpenState;
        this.isLoading = false;
        this.employeeForm?.reset();
        this.loadEmployees();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  onOpenModal(event: Event, employee: Employee) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
      data: employee,
    };

    const dialogRef = this.dialog.open(EmployeeModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.updateEmployee(result);
      }
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  updateEmployee(employee: Employee) {
    this.isLoading = true;
    this.employeeService.updateEmployee(employee).subscribe({
      next: () => {
        // this.dataSource = this.dataSource.map((emp) =>
        //   emp.id === employee.id ? employee : emp
        // );
        this.isLoading = false;
        this.changeDetectorRef.detectChanges();
        this.loadEmployees();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  deleteEmployee(event: Event, employee: Employee) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(employee);
  }

  applyFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();

    this.searchTerm = filterValue;

    if (this.searchTerm.length > 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployees();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployees();
    }
  }

  openConfirmDialog(employee: Employee): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete  ${employee.firstName} ${employee.lastName}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        if (employee.id !== undefined) {
          this.employeeService.deleteEmployee(employee.id).subscribe({
            next: () => {
              // this.dataSource = this.dataSource.filter(
              //   (emp) => emp.id !== employee.id
              // );
              this.changeDetectorRef.detectChanges();
              this.isLoading = false;
              this.loadEmployees();
            },
            error: (error) => {
              this.isLoading = false;
              this.alertMessage =
                error.message || "Something went wrong please try again!!!";
              this.changeDetectorRef.detectChanges();
            },
          });
        }
      }
    });
  }

  validateEmails(control: FormControl) {
    const emailRegex =
      /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
    const emailList = control.value
      ?.split(",")
      ?.map((email: string) => email.trim());

    if (!emailList?.every((email: string) => emailRegex?.test(email))) {
      return { invalidEmails: true };
    }

    return null;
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
      this.loadEmployees();
    }
  }

  loadRegions() {
    this.regionService.getAllRegions().subscribe({
      next: (regions) => {
        this.regions = regions.data || [];
        this.filteredRegions = this.regionInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filter(value)),
        );

        if ((regions?.data?.length ?? 0) <= 1) {
          this.employeeForm.get("regionInput")?.clearValidators();
          this.employeeForm.get("regionInput")?.updateValueAndValidity();
          this.selectedRegions = regions.data ?? [];
        }
      },
      error: () => {
        this.employeeForm.get("regionInput")?.clearValidators();
        this.employeeForm.get("regionInput")?.updateValueAndValidity();
      },
    });
  }

  private _filter(value: string | Region): Region[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as Region)?.name?.toLowerCase() ?? "";
    } else {
      filterValue = "";
    }

    return this.regions.filter((region) =>
      region.name?.toLowerCase().includes(filterValue),
    );
  }

  removeRegion(region: Region): void {
    const index = this.selectedRegions.indexOf(region);

    if (index >= 0) {
      this.selectedRegions.splice(index, 1);
    }
    this.regionInputControl.setValue(this.selectedRegions);
    this.filteredRegions = this.regionInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value)),
    );
  }

  selectRegion(event: MatAutocompleteSelectedEvent): void {
    const selectedRegion = this.regions.find(
      (region) => region?.name?.trim() === event.option.viewValue.trim(),
    );

    if (selectedRegion && !this.selectedRegions.includes(selectedRegion)) {
      this.selectedRegions.push(selectedRegion);
    }

    this.regionInputControl.setValue(selectedRegion);
    event.option.deselect();
    this.filteredRegions = this.regionInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value)),
    );
  }

  getStatus(employe: Employee): string {
    return (employe.status ?? "0") == "approved" ? "Resigned" : "Active";
  }

  isRowStriked(employe: Employee): boolean {
    return (employe.status ?? "0") == "approved" ? true : false;
  }

  clearSearch(input: HTMLInputElement) {
    this.searchTerm = "";
    input.value = "";
    if (this.searchTerm.length >= 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployees();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployees();
    }
  }

  onToggleChange() {
    this.showResignedEmployees = !this.showResignedEmployees;
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.loadEmployees();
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

  navigateToEmployeeDetails(event: Event, employee: Employee) {
    event.stopImmediatePropagation();
    const url = `employees/detail/${employee.id}`;
    this.router.navigate([url], { state: { isFromEmployees: true } });
  }
  navigateToBankDetails() {
    const url = `hr/employee/employee-bank-details`;
    this.router.navigate([url], { state: { isFromEmployees: true } });
  }

  navigateToCompliance() {
    const url = `hr/employee/compliance`;
    this.router.navigate([url], { state: { isFromEmployees: true } });
  }

  isSuperAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin"
    );
  }
}
