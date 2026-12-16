import { BrandingService } from "../../common/services/branding-service";
import { isDayOff } from "../../model/branding";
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
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectChange, MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import _, { map } from "lodash";
import { timeAgo } from "../../common/date.format";
import { Pagination } from "../../model/company-service";
import { Schedule, ScheduleExport } from "../../model/schedule";
import { AuthService } from "../auth/auth.service";
import { CompanyManager } from "../companies/company.manager";
import {
  FullCalendarComponent,
  FullCalendarModule,
} from "@fullcalendar/angular";
import { CalendarOptions } from "@fullcalendar/core"; // useful for typechecking
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import { Availability, Employee } from "../../model/employe";
import { EmployeeService } from "../employees/employee.service";
import { ScheduleFilterRequest } from "../../model/schedule-filter-request";
import { EmployeeWorkScheduleModalComponent } from "./employee-work-schedule-modal/employee-work-schedule-modal.component";
import { RegionService } from "../regions/region.service";
import { Region } from "../../model/region";
import { HolidayService } from "../hr/holidays/holiday-service";
import { Holiday } from "../../../app/model/holiday";

@Component({
  selector: "app-employees-work-schedule",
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
  templateUrl: "./employees-work-schedule.component.html",
  styleUrl: "./employees-work-schedule.component.scss",
})
export class EmployeesWorkScheduleComponent {
  /** The firm's working week (Settings → Branding) */
  private branding = inject(BrandingService).branding;

  @ViewChild("calendar") calendarComponent!: FullCalendarComponent;
  filterForm: FormGroup;
  isLoading = false;
  isMySchedule = false;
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

  filter: ScheduleFilterRequest;
  currentFilter: ScheduleFilterRequest;

  selection = new SelectionModel<any>(true, []);
  employeeId: string | null = "-1";
  dateTotalMinutes = new Map<string, number>(); // "2025-11-12" → 360
  dateTotalAvailabilityMinutes = new Map<string, number>();

  calendarOptions: CalendarOptions = {
    initialView: "dayGridMonth",
    height: "70vh",
    headerToolbar: {
      right: "prev,next",
      left: "",
      center: "title",
    },
    plugins: [dayGridPlugin, interactionPlugin],
    datesSet: this.onDatesSet.bind(this),
    dateClick: (arg) => this.handleDateClick(arg),
    eventClick: (arg) => this.handleEventClick(arg),
    eventDidMount: (info) => {
      const isLeave = info.event.extendedProps["isLeave"];
      const leaveTypeName = info.event.extendedProps["leaveTypeName"];
      if (isLeave) {
        info.el.style.backgroundColor = this.getLeaveColor(
          leaveTypeName,
          false,
        );
      }
    },
    dayCellDidMount: (info) => {
      const isClosed = isDayOff(info.date, this.branding.workWeek);
      if (isClosed) {
        info.el.style.backgroundColor = "rgba(241, 209, 209, 0.5)";
      }
    },
    dayCellContent: (arg: any) => {
      const rawDate = arg.date.toISOString().split("T")[0];
      const dateStr = this.convertToLocalDate(rawDate);
      const scheduleMinutes = this.dateTotalMinutes.get(dateStr) || 0;
      const availMinutes = this.dateTotalAvailabilityMinutes.get(dateStr) || 0;

      let html = `<div style="padding:4px 0;text-align:center;">${arg.dayNumberText}</div>`;

      // Calculate left position for schedule label
      let scheduleLeftOffset = "20px";
      if (arg.dayNumberText >= 9) scheduleLeftOffset = "30px";

      // === Existing Schedule Time Label ===
      if (scheduleMinutes > 0) {
        const hours = Math.floor(scheduleMinutes / 60);
        const minutes = scheduleMinutes % 60;
        const label =
          hours > 0
            ? `${hours}h${minutes > 0 ? ` ${minutes}m` : ""}`
            : `${minutes}m`;

        let bgColor = "#d32f2f";
        if (scheduleMinutes >= 360) bgColor = "#2e7d32";
        else if (scheduleMinutes >= 180) bgColor = "#ef6c00";

        html += `
      <div style="
        position:absolute;
        top:4px; 
        left:${scheduleLeftOffset};
        background:${bgColor};
        color:white;
        font-size:9px;
        font-weight:700;
        padding:3px 6px;
        border-radius:12px;
        width:48px;
        height:25px;
        text-align:center;
        box-shadow:0 2px 6px rgba(0,0,0,0.3);
        z-index:10;
        font-family:system-ui, sans-serif;
        display:flex;
        align-items:center;
        justify-content:center;
        gap:4px;
      ">${label}</div>`;
      }

      // === Availability Time Label (placed RIGHT AFTER schedule label) ===
      if (availMinutes > 0) {
        const hours = Math.floor(availMinutes / 60);
        const minutes = availMinutes % 60;
        const availLabel =
          hours > 0
            ? `${hours}h${minutes > 0 ? ` ${minutes}m` : ""}`
            : `${minutes}m`;

        // If schedule label exists → push availability to the right of it
        let availLeftOffset =
          scheduleMinutes > 0
            ? `calc(${scheduleLeftOffset} + 54px)` // 48px width + 6px gap
            : scheduleLeftOffset; // otherwise same as schedule

        html += `
      <div style="
        position:absolute;
        top:4px; 
        left:${availLeftOffset};
        background:#1976d2;
        color:white;
        font-size:9px;
        font-weight:700;
        padding:3px 6px;
        border-radius:12px;
        min-width:48px;
        height:25px;
        text-align:center;
        box-shadow:0 2px 6px rgba(0,0,0,0.3);
        z-index:10;
        font-family:system-ui, sans-serif;
        display:flex;
        align-items:center;
        justify-content:center;
      ">${availLabel}</div>`;
      }

      return { html };
    },
  };

  schedules: ScheduleExport[] = [];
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
  holidayMap: Map<string, Holiday> = new Map();
  private holidaysLoaded = false;
  private schedulesLoaded = false;

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private employeeService: EmployeeService,
    private authService: AuthService,
    private regionService: RegionService,
    private holidayService: HolidayService,
  ) {
    this.isMySchedule = this.router.url.includes("my-schedule") ?? false;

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

    if (this.isMySchedule) {
      this.currentFilter.employeeId = this.employeeId;
    } else if (this.isSuperAdmin()) {
      this.loadRegions();
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.loadEmployees();
    }
  }

  ngOnInit(): void {
    this.filterForm = this.fb.group({
      employee: ["", Validators.required],
      regionInput: ["all"],
    });
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.calendarComponent?.getApi()?.updateSize();
    }, 100);
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getStatusOrDateColor(
    status: string | undefined,
    date: Date | string | undefined,
  ): string | undefined {
    if (date) {
      const today = new Date();
      const dateInLocal = new Date(date);
      today.setHours(23, 59, 59, 999);
      if (dateInLocal < today && status !== "COMPLETED") {
        return "red";
      }
    }

    switch (status) {
      case "INPROGRESS":
        return "orange";
      case "COMPLETED":
        return "green";
      case "TODO":
        return "grey";
      default:
        return undefined;
    }
  }

  getPhasePercentage(percentage?: number): string {
    if (percentage) {
      return `${percentage}%`;
    } else {
      return "--";
    }
  }

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  hasSelection() {
    return this.selection.hasValue() === true;
  }

  handleDateClick(arg: any) {
    const clickedDate = arg.date;
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0); // Start of yesterday

    // Optional: Reset clicked date to start of day for accurate comparison
    const clickedDateStart = new Date(clickedDate);
    clickedDateStart.setHours(0, 0, 0, 0);
    let allowEdit =
      (this.isMySchedule && clickedDateStart >= yesterday) ||
      this.isSuperAdmin();

    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      height: "90vh",
      data: {
        employeeId: this.employeeId,
        employee: this.selectedEmployee,
        date: arg.date,
        isMySchedule: allowEdit,
      },
    };
    const dialogRef = this.dialog.open(
      EmployeeWorkScheduleModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      this.schedulesLoaded = false;
      this.holidaysLoaded = false;
      this.getSchedules();
      this.getHolidays();
    });
  }

  handleEventClick(arg: any) {
    // const clickedDate = arg.event.start;
    // const today = new Date();
    // const yesterday = new Date(today);
    // yesterday.setDate(today.getDate() - 1);
    // yesterday.setHours(0, 0, 0, 0); // Start of yesterday

    // // Optional: Reset clicked date to start of day for accurate comparison
    // const clickedDateStart = new Date(clickedDate);
    // clickedDateStart.setHours(0, 0, 0, 0);
    // let allowEdit =
    //   (this.isMySchedule && clickedDateStart >= yesterday) ||
    //   this.isSuperAdmin();

    const clickedDate = arg.event.start;
    const today = new Date();
    let thresholdDate = new Date(today);
    thresholdDate.setDate(today.getDate() - 1); // Start with yesterday
    thresholdDate.setHours(0, 0, 0, 0); // Start of the day

    // If yesterday was a day off, go back past it (give one extra working day)
    for (let i = 0; i < 7 && isDayOff(thresholdDate, this.branding.workWeek); i++) {
      thresholdDate.setDate(thresholdDate.getDate() - 1);
      thresholdDate.setHours(0, 0, 0, 0); // Reset to start of the new threshold day
    }

    // Optional: Reset clicked date to start of day for accurate comparison
    const clickedDateStart = new Date(clickedDate);
    clickedDateStart.setHours(0, 0, 0, 0);

    let allowEdit =
      (this.isMySchedule && clickedDateStart >= thresholdDate) ||
      this.isSuperAdmin();

    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      height: "90vh",
      data: {
        employeeId: this.employeeId,
        employee: this.selectedEmployee,
        date: arg.event.start,
        isMySchedule: allowEdit,
      },
    };
    const dialogRef = this.dialog.open(
      EmployeeWorkScheduleModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      this.schedulesLoaded = false;
      this.holidaysLoaded = false;
      this.getSchedules();
      this.getHolidays();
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

  onEmployeeChange(event: MatSelectChange) {
    this.selectedEmployee = event.value;
    this.currentFilter.employees = [];
    this.currentFilter.employeeId = this.selectedEmployee?.id;
    this.employeeId = this.selectedEmployee?.id ?? "-1";
    this.schedulesLoaded = false;
    this.holidaysLoaded = false;
    this.getSchedules();
    this.getHolidays();
  }

  onDatesSet(info: any) {
    const activeStart = new Date(info.view.activeStart); // Start of visible calendar
    const activeEnd = new Date(info.view.activeEnd); // End of visible calendar

    this.currentFilter.fromDate = activeStart.toISOString();
    this.currentFilter.toDate = activeEnd.toISOString();
    this.schedulesLoaded = false;
    this.holidaysLoaded = false;
    this.getSchedules();
    this.getHolidays();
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
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "accountingadmin"
    );
  }

  onRegionChange() {
    this.selectedEmployee = null;
    const selectedValue = this.filterForm.get("regionInput")?.value;
    if (selectedValue && selectedValue === "all") {
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.getEmployeesBasedOnRegion(selectedValue.id);
    }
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
      Other: "#a7dedc",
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

  getSchedules() {
    this.isLoading = true;
    this.companyManager.getSchedulesOfEmployee(this.currentFilter).subscribe({
      next: (schedules) => {
        this.schedules = schedules.data || [];
        this.schedulesLoaded = true;
        this.isLoading = false;
        this.updateCalendarIfReady();
      },
      error: (error) => {
        this.schedules = [];
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  getHolidays() {
    this.holidayService.getHolidays(this.currentFilter).subscribe({
      next: (holidays) => {
        this.holidayMap.clear();
        const currentHolidays = holidays.data || [];

        for (const day of currentHolidays) {
          if (!day?.date || !day?.holidays) continue;
          for (const holiday of day.holidays) {
            if (!holiday.startDate || !holiday.endDate) continue;

            let currentDate = new Date(holiday.startDate);
            const endDate = new Date(holiday.endDate);

            while (currentDate <= endDate) {
              const dateStr = currentDate.toLocaleDateString("fr-CA");
              this.holidayMap.set(dateStr, holiday);
              currentDate.setDate(currentDate.getDate() + 1);
            }
          }
        }
        this.holidaysLoaded = true;
        this.isLoading = false;
        this.updateCalendarIfReady();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again later";
      },
    });
  }

  private updateCalendarIfReady() {
    if (this.holidaysLoaded && this.schedulesLoaded) {
      this.updateCalendar();
      this.holidaysLoaded = false;
      this.schedulesLoaded = false;
    }
  }

  private updateCalendar() {
    this.dateTotalMinutes.clear();
    this.dateTotalAvailabilityMinutes.clear();
    this.schedules.forEach((day: ScheduleExport) => {
      if (!day.date || !day.schedules) return;

      // const hasLeave = day.schedules.some(
      //   (schedule: Schedule) => schedule.isLeave
      // );

      // if (hasLeave) {
      //   return;
      // }
      let totalMinutes = 0;
      day.schedules.forEach((schedule: Schedule) => {
        if (schedule.timeSpend) {
          const mins = parseInt(schedule.timeSpend, 10);
          if (!isNaN(mins)) {
            totalMinutes += mins;
          }
        }
      });

      this.dateTotalMinutes.set(day.date, totalMinutes);
    });

    this.schedules.forEach((day: ScheduleExport) => {
      if (!day.date || !day.availability) return;

      let totalAvailMinutes = 0;
      day.availability.forEach((avail: Availability) => {
        if (avail.durationMinutes) {
          totalAvailMinutes += avail.durationMinutes;
        }
      });

      this.dateTotalAvailabilityMinutes.set(day.date, totalAvailMinutes);
    });

    const scheduleEvents = this.schedules.flatMap((day: any) =>
      day.schedules.map((schedule: any) => {
        let eventTitleForService = `* ${schedule.serviceName} for ${schedule.serviceCompanyName}`;
        let clientName = schedule.taskCompanyName
          ? schedule.taskCompanyName
          : (schedule.remarks ?? "");
        let eventTitleForTask = `* ${schedule.description} - ${clientName}`;
        let taskColor = schedule.isService
          ? this.getStatusOrDateColor(
              schedule.statusType,
              schedule.serviceEndDate,
            )
          : "#000000";

        let eventTitle = "";
        let eventTitleForLeave = `Leave - ${schedule.leaveTypeName}`;

        if (schedule.isLeave) {
          taskColor = "#ffffff";
          eventTitle = eventTitleForLeave;
        } else if (schedule.isService) {
          eventTitle = eventTitleForService;
        } else {
          eventTitle = eventTitleForTask;
        }

        let leaveStartDate = new Date(schedule.startDate);

        return {
          title: eventTitle,
          start: schedule.isLeave
            ? leaveStartDate?.toISOString().split("T")[0]
            : this.convertToLocalDate(day.date),
          allDay: true,
          backgroundColor: "transparent",
          borderColor: "transparent",
          textColor: taskColor,
          extendedProps: {
            status: schedule.statusType,
            phase: schedule.phaseName,
            employee: `${schedule.employeeFirstName} ${schedule.employeeLastName}`,
            percentage: schedule.percentage,
            remarks: schedule.remarks,
            companyId: schedule.companyId,
            isLeave: schedule.isLeave,
            leaveTypeName: schedule.leaveTypeName,
            leaveType: schedule.leaveType,
          },
        };
      }),
    );

    const holidayEvents = Array.from(this.holidayMap.entries()).map(
      ([dateStr, holiday]) => ({
        title: `\n ${holiday.name} \n`,
        start: dateStr,
        allDay: true,
        backgroundColor: "rgba(241, 209, 209, 0.5)",
        borderColor: "rgba(241, 209, 209, 0.5)",
        textColor: "red",
        extendedProps: {
          isHoliday: true,
        },
      }),
    );

    this.calendarOptions.events = [...scheduleEvents, ...holidayEvents];

    setTimeout(() => {
      this.calendarComponent?.getApi()?.updateSize();
      this.calendarComponent?.getApi()?.render();
      this.isLoading = false;
    }, 100);
  }
}
