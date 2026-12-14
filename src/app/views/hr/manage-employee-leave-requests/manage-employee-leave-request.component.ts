import { SelectionModel } from "@angular/cdk/collections";
import { CommonModule, NgIf } from "@angular/common";
import { Component, inject } from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatDialog } from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectChange, MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { Router } from "@angular/router";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { timeAgo } from "../../../common/date.format";
import { Pagination } from "../../../model/company-service";
import { Employee } from "../../../model/employe";
import { Leave, LeaveSummary } from "../../../model/leave";
import { LeaveFilterRequest } from "../../../model/leave-filter-request";
import { Region } from "../../../model/region";
import { AuthService } from "../../auth/auth.service";
import { EmployeeService } from "../../employees/employee.service";
import { RegionService } from "../../regions/region.service";
import { LeaveService } from "../leave-service";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatChipsModule } from "@angular/material/chips";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatIconModule } from "@angular/material/icon";
import { MatPaginatorModule } from "@angular/material/paginator";
import { MatTabsModule } from "@angular/material/tabs";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { FullCalendarModule } from "@fullcalendar/angular";
import { LeaveRequestModalComponent } from "./leave-request-modal/leave-request-modal.component";
import { EventBusService } from "../../../common/event-bus-service";

@Component({
  selector: "app-manage-employee-leave",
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
  templateUrl: "./manage-employee-leave-request.component.html",
  styleUrl: "./manage-employee-leave-request.component.scss",
})
export class ManageEmployeeLeaveRequestComponent {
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

  filter: LeaveFilterRequest;
  currentFilter: LeaveFilterRequest;

  selection = new SelectionModel<any>(true, []);
  employeeId: string | null = "-1";

  leaves: LeaveSummary[] = [];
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

  displayedColumns: string[] = [
    "employee",
    "appliedOn",
    "leaveType",
    "startDate",
    "endDate",
    "days",
  ];

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private leaveService: LeaveService,
    private employeeService: EmployeeService,
    private authService: AuthService,
    private regionService: RegionService,
    private eventBus: EventBusService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";

    this.filterForm = this.fb.group({
      employee: ["", Validators.required],
      regionInput: ["all"],
    });

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const fromDate = startOfMonth.toISOString();

    const endOfMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
    );

    const toDate = endOfMonth.toISOString();

    this.filter = {
      employees: [],
      fromDate,
      toDate,
    };

    this.currentFilter = this.filter;

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });

    if (this.isSuperAdmin()) {
      this.loadRegions();
    }

    this.getLeaveRequests();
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

  getLeaveRequests() {
    this.isLoading = true;
    this.leaveService.getLeaveRequests(this.currentFilter).subscribe({
      next: (leaves) => {
        this.leaves = leaves.data || [];
        this.isLoading = false;
      },
      error: (error) => {
        this.leaves = [];
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again later";
      },
    });
  }

  getLeaveRequestForRegion() {
    this.isLoading = true;
    this.leaveService.getLeaveRequests(this.currentFilter).subscribe({
      next: (leaves) => {
        this.leaves = leaves.data || [];
        this.isLoading = false;
      },
      error: (error) => {
        this.leaves = [];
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
    this.currentFilter.regionId = undefined;
    const selectedValue = this.filterForm.get("regionInput")?.value;
    if (selectedValue && selectedValue === "all") {
      this.getLeaveRequests();
    } else {
      this.currentFilter.regionId = selectedValue.id;
      this.getLeaveRequestForRegion();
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

  getLeaveColor(leaveType: string, isHalfDay: boolean): string {
    const leaveColors: { [key: string]: string } = {
      Sick: "#ff6961", // Red
      Casual: "#f39c12", // Orange
      Annual: "#2ecc71", // Green
      Maternity: "#9b59b6", // Purple
      Paternity: "#3498db", // Blue
      Unpaid: "#95a5a6", // Gray
      Other: "#34495e", // Dark Gray
    };

    let baseColor = leaveColors[leaveType] || "#34495e";

    // Lighten color for half-day leave
    return isHalfDay ? this.lightenColor(baseColor, 0.3) : baseColor;
  }

  lightenColor(hex: string, percent: number): string {
    const num = parseInt(hex.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent * 100);
    const R = (num >> 16) + amt;
    const G = ((num >> 8) & 0x00ff) + amt;
    const B = (num & 0x0000ff) + amt;
    return `rgb(${Math.min(R, 255)}, ${Math.min(G, 255)}, ${Math.min(B, 255)})`;
  }

  formatDays(days: string): string {
    const num = parseFloat(days); // Convert string to number
    return num % 1 === 0 ? num.toFixed(0) : num.toFixed(1);
  }

  onOpenModal(event: Event, leave: Leave) {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: leave,
    };
    const dialogRef = this.dialog.open(
      LeaveRequestModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      this.getLeaveRequests();
      this.sendLeaveRequestCountEvent();
    });
  }
}
