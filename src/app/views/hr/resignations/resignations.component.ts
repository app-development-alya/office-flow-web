import { SelectionModel } from "@angular/cdk/collections";
import { NgIf, CommonModule } from "@angular/common";
import { Component, inject, ViewChild } from "@angular/core";
import {
  FormGroup,
  FormBuilder,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import { MatSelectChange, MatSelectModule } from "@angular/material/select";
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { FullCalendarComponent } from "@fullcalendar/angular";
import { CalendarOptions } from "@fullcalendar/core/index.js";
import { timeAgo } from "../../../common/date.format";
import { Pagination } from "../../../model/company-service";
import { CompanyServiceActivityLog } from "../../../model/company-service-log";
import { Employee } from "../../../model/employe";
import { Leave, LeaveSummary } from "../../../model/leave";
import { LeaveFilterRequest } from "../../../model/leave-filter-request";
import { Region } from "../../../model/region";
import { AuthService } from "../../auth/auth.service";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { EmployeeService } from "../../employees/employee.service";
import { RegionService } from "../../regions/region.service";
import { LeaveActivityLogComponent } from "../employee-leave-summary/leave-activity-log/leave-activity-log.component";
import { EmployeeLeavesModalComponent } from "../employee-leaves/employee-leaves-modal/employee-leaves-modal.component";
import { LeaveService } from "../leave-service";
import { Resignation } from "../../../model/resignation";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { ResignationRequestModalComponent } from "./resignation-request-modal/resignation-request-modal.component";

@Component({
  selector: "app-resignations",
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
  ],
  templateUrl: "./resignations.component.html",
  styleUrl: "./resignations.component.scss",
})
export class ResignationsComponent {
  @ViewChild("calendar") calendarComponent!: FullCalendarComponent;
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
  employeeId: string | null = null;

  resignations: Resignation[] = [];

  selectedRegion?: Region | null;

  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  isSidebarOpen: boolean = false;

  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 99999,
  };

  regions: Region[] = [];

  displayedColumns: string[] = [
    "employee",
    "startDate",
    "endDate",
    "reason",
    "notes",
    "status",
  ];
  logs: CompanyServiceActivityLog[] = [];

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    private authService: AuthService,
    private regionService: RegionService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;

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

    this.currentFilter.employees = [];
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.calendarComponent?.getApi()?.updateSize();
    }, 100);
  }

  ngOnInit(): void {
    this.filterForm = this.fb.group({
      employee: ["", Validators.required],
      regionInput: ["all"],
    });
    if (this.isSuperAdmin()) {
      this.loadRegions();
    }
    this.getResignations();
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

  getResignations() {
    this.isLoading = true;
    this.employeeService.getResignations(this.selectedRegion?.id).subscribe({
      next: (leaves) => {
        this.resignations = leaves.data || [];
        this.isLoading = false;
      },
      error: (error) => {
        this.resignations = [];
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again later";
      },
    });
  }

  deleteEvent(event: any) {
    const leave = event.extendedProps.leave as Leave;

    this.openConfirmDialog(leave);
  }

  getEventLog(event: any) {
    const leave = event.extendedProps.leave as Leave;

    this.getActivityLog(leave);
  }

  getActivityLog(leave?: Leave) {
    const dialogConfig: any = {
      width: this.maxWidth,
      data: { leave: leave },
    };
    this.dialog.open(LeaveActivityLogComponent, dialogConfig);
  }

  openConfirmDialog(leave: Leave): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete this leave?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.deleteLeave(leave.id ?? "");
      }
    });
  }

  deleteLeave(resignationId: string | number) {
    this.isLoading = true;
    this.employeeService.deleteResignation(resignationId).subscribe({
      next: () => {
        this.getResignations();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage = error.message || "Failed to delete leave";
      },
    });
  }

  onDatesSet(info: any) {
    const activeStart = new Date(info.view.activeStart); // Start of visible calendar
    const activeEnd = new Date(info.view.activeEnd); // End of visible calendar

    this.currentFilter.fromDate = activeStart.toISOString();
    this.currentFilter.toDate = activeEnd.toISOString();

    if (
      this.currentFilter.employeeId != undefined &&
      this.currentFilter.employeeId != null
    ) {
      this.getResignations();
    }
  }

  convertToLocalDate(dateString: string): string {
    const assumedUTCDate = new Date(`${dateString}T20:00:00Z`);
    return assumedUTCDate.toLocaleDateString("fr-CA");
  }

  isSuperAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin"
    );
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin"
    );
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

    return baseColor;
    // Lighten color for half-day leave
    // return isHalfDay ? this.lightenColor(baseColor, 0.3) : baseColor;
  }

  getStatusColor(leaveStatus: number | string): string {
    const statusColors: { [key: string]: string } = {
      "0": "#34495e", // Grey (Pending)
      "1": "#2ecc71", // Green (Approved)
      "2": "#e74c3c", // Red (Rejected)
      "3": "#f39c12", // Orange (Waiting for Deletion - Optional)
    };

    return statusColors[String(leaveStatus)] || "#34495e"; // Default Dark Gray
  }

  lightenColor(hex: string, percent: number): string {
    const num = parseInt(hex.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent * 100);
    const R = (num >> 16) + amt;
    const G = ((num >> 8) & 0x00ff) + amt;
    const B = (num & 0x0000ff) + amt;
    return `rgb(${Math.min(R, 255)}, ${Math.min(G, 255)}, ${Math.min(B, 255)})`;
  }

  onRegionChange() {
    const selectedValue = this.filterForm.get("regionInput")?.value;
    this.selectedRegion = null;
    this.employeeId = null;
    this.currentFilter.employeeId = this.employeeId || undefined;
    if (selectedValue && selectedValue !== "all") {
      this.selectedRegion = selectedValue;
    }

    this.getResignations();
  }

  editLeave(arg: any) {
    let leave = arg.event.extendedProps.leave as Leave;
    this.navigateToLeaveRequest(leave, true);
  }

  navigateToLeaveRequest(leave?: Leave, isEdit: boolean = false) {
    const dialogConfig: any = {
      maxWidth: `${this.maxWidth}px`,
      maxHeight: "90vh",
      data: { employee: this.employeeId, leave: leave, isEdit: isEdit },
    };
    const dialogRef = this.dialog.open(
      EmployeeLeavesModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        setTimeout(() => {
          this.getResignations();
        }, 100);
      }
    });
  }

  onOpenModal(event: Event, resignation: Resignation) {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      width: `90vh`,
      maxHeight: `${this.maxHeight}px`,
      data: resignation,
    };
    const dialogRef = this.dialog.open(
      ResignationRequestModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      this.getResignations();
    });
  }
  initials(firstName?: string | null, lastName?: string | null): string {
    return (
      ((firstName?.[0] || "") + (lastName?.[0] || "")).toUpperCase() || "?"
    );
  }

  trackById = (_: number, row: any) => row?.id ?? row;
}
