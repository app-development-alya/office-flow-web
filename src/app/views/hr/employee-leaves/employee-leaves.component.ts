import { BrandingService } from "../../../common/services/branding-service";
import { isDayOff } from "../../../model/branding";
import { SelectionModel } from "@angular/cdk/collections";
import { NgIf, CommonModule } from "@angular/common";
import { Component, inject, ViewChild } from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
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
import {
  FullCalendarComponent,
  FullCalendarModule,
} from "@fullcalendar/angular";
import { CalendarOptions } from "@fullcalendar/core";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { timeAgo } from "../../../common/date.format";
import { Pagination } from "../../../model/company-service";
import { Employee } from "../../../model/employe";
import { Region } from "../../../model/region";
import { AuthService } from "../../auth/auth.service";
import { EmployeeService } from "../../employees/employee.service";
import { RegionService } from "../../regions/region.service";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import { LeaveService } from "../leave-service";
import { LeaveFilterRequest } from "../../../model/leave-filter-request";
import { Leave, LeaveSummary } from "../../../model/leave";
import { EmployeeLeavesModalComponent } from "./employee-leaves-modal/employee-leaves-modal.component";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { LeaveType } from "../../../model/leave-type";
import { LeaveActivityLogComponent } from "../employee-leave-summary/leave-activity-log/leave-activity-log.component";

@Component({
  selector: "app-employee-leaves",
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
  templateUrl: "./employee-leaves.component.html",
  styleUrl: "./employee-leaves.component.scss",
})
export class EmployeeLeavesComponent {
  /** The firm's working week (Settings → Branding) */
  private branding = inject(BrandingService).branding;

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
  employeeId: string | null = "-1";

  calendarOptions: CalendarOptions = {
    initialView: "dayGridMonth",
    height: "70vh",
    aspectRatio: 1.5,
    headerToolbar: {
      right: "prev,next",
      left: "",
      center: "title",
    },
    plugins: [dayGridPlugin, interactionPlugin],
    datesSet: this.onDatesSet.bind(this),
    eventClick: (arg) => this.editLeave(arg),
    dayCellDidMount: (info) => {
      const isClosed = isDayOff(info.date, this.branding.workWeek);
      if (isClosed) {
        info.el.style.backgroundColor = "rgba(241, 209, 209, 0.5)";
      }
    },
    showNonCurrentDates: false,
  };

  leaves: Leave[] = [];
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

  leaveColors: { [key: string]: string } = {
    Sick: "#ff6961", // Red
    Casual: "#f39c12", // Orange
    Annual: "#2ecc71", // Green
    Maternity: "#9b59b6", // Purple
    Paternity: "#3498db", // Blue
    Unpaid: "#95a5a6", // Gray
    Other: "#34495e", // Dark Gray
  };

  leaveSummary: LeaveSummary[] = [];
  displayedColumns: string[] = ["leaveType", "total", "remaining", "taken"];
  leaveTypes: LeaveType[] = [];

  isOnNoticePeriod = false;

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private leaveService: LeaveService,
    private employeeService: EmployeeService,
    private authService: AuthService,
    private regionService: RegionService,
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

    this.currentFilter.employees = [];
    this.currentFilter.employeeId = this.employeeId;
    this.getLeaves();
    this.getLeaveSummaryOfEmployee();
    this.loadLeaveTypes();
    this.getNoticePeriodStatus();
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
  }

  getLeaveSummaryOfEmployee() {
    this.isLoading = true;
    this.leaveService.getLeaveSummaryOfEmployee(this.currentFilter).subscribe({
      next: (leaves) => {
        this.leaveSummary = leaves.data || [];

        this.isLoading = false;
        setTimeout(() => {
          this.calendarComponent?.getApi()?.updateSize();
        }, 100);
      },
      error: (error) => {
        this.leaveSummary = [];
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again later";
      },
    });
  }

  deleteEvent(event: any) {
    const leave = event.extendedProps.leave as Leave;
    if (leave?.id) {
      this.openConfirmDialog(leave);
    }
  }

  downloadDocument(event: any) {
    const leave = event.extendedProps.leave as Leave;
    if (leave?.id) {
      this.leaveService.fetchDocumentUrl(leave.id).subscribe({
        next: (url) => {
          this.isLoading = false;
          this.downloadFileFromURL(url.url);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong, please try again later";
        },
      });
    }
  }

  downloadFileFromURL(url: string) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.click();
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

  getLeaves() {
    this.isLoading = true;
    this.leaveService.getLeavesOfEmployee(this.currentFilter).subscribe({
      next: (leaves) => {
        this.leaves = leaves.data || [];

        this.calendarOptions.events = this.leaves.flatMap((day: any) =>
          day.leaves.flatMap((leave: any) => {
            const events = [
              {
                // Initialize with a sample event
                title: "",
                start: "",
                allDay: true,
                backgroundColor: "",
                borderColor: "",
                textColor: "",
                extendedProps: {
                  leave: {},
                  hasDocument: 0,
                },
              },
            ];

            events.pop();

            let currentDate = new Date(leave.startDate);
            let endDate = new Date(leave.endDate);

            while (currentDate <= endDate) {
              let eventTitle = `${leave.leaveTypeName}`;

              let startHours = new Date(leave.startDate).getHours();
              let endHours = new Date(leave.endDate).getHours();

              let leaveType = "";

              if (
                currentDate.toDateString() ===
                  new Date(leave.startDate).toDateString() &&
                currentDate.toDateString() ===
                  new Date(leave.endDate).toDateString()
              ) {
                if (startHours >= 13) {
                  leaveType = "Half Day (Afternoon)";
                } else if (endHours < 13) {
                  leaveType = "Half Day (Forenoon)";
                }
              } else {
                if (
                  currentDate.toDateString() ===
                    new Date(leave.startDate).toDateString() &&
                  startHours >= 13
                ) {
                  leaveType = "Half Day (Afternoon)";
                } else if (
                  currentDate.toDateString() ===
                    new Date(leave.endDate).toDateString() &&
                  endHours < 13
                ) {
                  leaveType = "Half Day (Forenoon)";
                }
              }

              events.push({
                title: `${eventTitle} ${leaveType ? ` - ${leaveType}` : ""}`,
                start: currentDate.toISOString().split("T")[0],
                allDay: true,
                backgroundColor: this.getStatusColor(leave.status),
                borderColor: this.getStatusColor(leave.status),
                textColor: "#ffffff",
                extendedProps: {
                  leave: leave,
                  hasDocument: leave.hasDocument,
                },
              });

              currentDate.setDate(currentDate.getDate() + 1);
            }

            return events;
          }),
        );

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

  deleteLeave(leaveId: string | number) {
    this.isLoading = true;
    this.leaveService.deleteLeave(leaveId).subscribe({
      next: () => {
        this.getLeaves();
        this.getLeaveSummaryOfEmployee();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage = error.message || "Failed to delete leave";
      },
    });
  }

  addLeave() {
    this.navigateToLeaveRequest();
  }

  editLeave(arg: any) {
    let leave = arg.event.extendedProps.leave as Leave;
    if (leave.status !== 1) {
      this.navigateToLeaveRequest(leave, true);
    }
  }

  navigateToLeaveRequest(leave?: Leave, isEdit: boolean = false) {
    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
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
          this.getLeaves();
          this.getLeaveSummaryOfEmployee();
        }, 100);
      }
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
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  onDatesSet(info: any) {
    const activeStart = new Date(info.view.activeStart); // Start of visible calendar
    const activeEnd = new Date(info.view.activeEnd); // End of visible calendar

    this.currentFilter.fromDate = activeStart.toISOString();
    this.currentFilter.toDate = activeEnd.toISOString();

    this.getLeaves();
    this.getLeaveSummaryOfEmployee();
  }

  convertToLocalDate(dateString: string): string {
    const assumedUTCDate = new Date(`${dateString}T20:00:00Z`);
    return assumedUTCDate.toLocaleDateString("fr-CA");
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

  getEmployeesBasedOnRegion(regionId: number | null) {
    this.isLoadingEmployees = true;
    this.isLoading = true;
    this.employeeService.getAllEmployeesBasedOnRegion(regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.isLoadingEmployees = false;
        this.isLoading = false;
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.isLoadingEmployees = false;
        this.isLoading = false;
      },
    });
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

  loadLeaveTypes() {
    this.isLoading = true;
    this.leaveService.getLeaveTypes().subscribe({
      next: (leaveTypes) => {
        this.isLoading = false;
        this.leaveTypes = leaveTypes || [];
      },
      error: (error) => {
        this.isLoading = false;
      },
    });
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

  getNoticePeriodStatus() {
    this.employeeService.isOnNoticePeriod().subscribe({
      next: (isOnNoticePeriod) => {
        this.isOnNoticePeriod = isOnNoticePeriod.inNoticePeriod;
      },
    });
  }
}
