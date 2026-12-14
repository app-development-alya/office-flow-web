import { SelectionModel } from "@angular/cdk/collections";
import { NgIf, CommonModule } from "@angular/common";
import { Component, inject } from "@angular/core";
import {
  ReactiveFormsModule,
  FormGroup,
  FormBuilder,
  Validators,
} from "@angular/forms";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatDialog } from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { FullCalendarModule } from "@fullcalendar/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { timeAgo } from "../../../../common/date.format";
import { EventBusService } from "../../../../common/event-bus-service";
import { Pagination } from "../../../../model/company-service";
import { Employee } from "../../../../model/employe";
import { LeaveSummary, Leave } from "../../../../model/leave";
import { LeaveFilterRequest } from "../../../../model/leave-filter-request";
import { Region } from "../../../../model/region";
import { AuthService } from "../../../auth/auth.service";
import { EmployeeService } from "../../../employees/employee.service";
import { LeaveService } from "../../../hr/leave-service";
import { LeaveRequestModalComponent } from "../../../hr/manage-employee-leave-requests/leave-request-modal/leave-request-modal.component";
import { RegionService } from "../../../regions/region.service";

@Component({
  selector: "app-employee-availability",
  standalone: true,
  imports: [
    NgIf,
    MatFormFieldModule,
    MatDatepickerModule,
    MatTableModule,
    CommonModule,
    MatInputModule,
    MatCardModule,
    NgbAlertModule,
    MatProgressBarModule,
    MatSelectModule,
    MatGridListModule,
    MatSelectModule,
    MatExpansionModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    ReactiveFormsModule,
    CommonModule,
    MatAutocompleteModule,
    MatPaginatorModule,
    MatCheckboxModule,
    MatTabsModule,
    FullCalendarModule,
  ],
  templateUrl: "./employee-availability.component.html",
  styleUrl: "./employee-availability.component.scss",
})
export class EmployeeAvailabilityComponent {
  filterForm: FormGroup;
  isLoading = false;

  alertMessage: string | null = null;

  dialog = inject(MatDialog);
  role: string | null = null;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 5,
  };

  pageIndex = 0;

  regionId?: string | number;
  selection = new SelectionModel<any>(true, []);
  employeeId: string | null = "-1";

  employees: Employee[] = [];

  selectedEmployee?: Employee | null;

  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  isSidebarOpen: boolean = false;

  isLoadingEmployees = false;

  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 99999,
  };

  regions: Region[] = [];

  displayedColumns: string[] = ["employee", "availableSince"];

  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    private authService: AuthService,
    private regionService: RegionService,
    private eventBus: EventBusService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";

    this.filterForm = this.fb.group({
      regionInput: ["all"],
    });

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });

    if (this.isSuperAdmin()) {
      this.loadRegions();
    }

    this.getAvailableEmployees();
  }

  ngOnInit(): void {
    this.filterForm = this.fb.group({
      employee: ["", Validators.required],
      regionInput: ["all"],
    });
  }

  sendLeaveRequestCountEvent(): void {
    this.eventBus.emit({
      type: "UPDATE_LEAVE_REQUEST_COUNT",
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  hasSelection() {
    return this.selection.hasValue() === true;
  }

  getAvailableEmployees() {
    this.isLoading = true;
    this.employeeService.getAvailableEmployees().subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.isLoading = false;
      },
      error: (error) => {
        this.employees = [];
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again later";
      },
    });
  }

  getAvailableEmployeesForRegion() {
    this.isLoading = true;
    this.employeeService.getAvailableEmployees(this.regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.isLoading = false;
      },
      error: (error) => {
        this.employees = [];
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again later";
      },
    });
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
    this.selectedEmployee = null;
    this.regionId = undefined;
    const selectedValue = this.filterForm.get("regionInput")?.value;
    if (selectedValue && selectedValue === "all") {
      this.getAvailableEmployees();
    } else {
      this.regionId = selectedValue.id;
      this.getAvailableEmployeesForRegion();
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

  navigateToEmployeeAvailabilityHistory() {
    const url = `/employee-availability/history`;
    this.router.navigate([url]);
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
}
