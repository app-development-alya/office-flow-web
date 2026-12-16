import { BrandingService } from "../../../common/services/branding-service";
import { isDayOff } from "../../../model/branding";
import { SelectionModel } from "@angular/cdk/collections";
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
import { CalendarOptions } from "@fullcalendar/core";
import { timeAgo } from "../../../../app/common/date.format";
import { Pagination } from "../../../../app/model/company-service";

import { Region } from "../../../../app/model/region";
import { ScheduleExport } from "../../../../app/model/schedule";
import { ScheduleFilterRequest } from "../../../../app/model/schedule-filter-request";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { EmployeeService } from "../../employees/employee.service";
import { RegionService } from "../../regions/region.service";

import { NgIf, CommonModule } from "@angular/common";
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
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import {
  FullCalendarComponent,
  FullCalendarModule,
} from "@fullcalendar/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";

import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";

import { HolidayService } from "../../hr/holidays/holiday-service";
import { Holiday } from "../../../../app/model/holiday";
@Component({
  selector: "app-employee-schedule-overview",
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
  templateUrl: "./employee-schedule-overview.component.html",
  styleUrl: "./employee-schedule-overview.component.scss",
})
export class EmployeeScheduleOverviewComponent {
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

  filter: ScheduleFilterRequest;
  currentFilter: ScheduleFilterRequest;

  selection = new SelectionModel<any>(true, []);
  employeeId: string | null = "-1";

  calendarOptions: CalendarOptions = {
    initialView: "dayGridMonth",
    height: "70vh", // 100% of the viewport height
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
          false
        );
      }
    },
    dayCellDidMount: (info) => {
      const isClosed = isDayOff(info.date, this.branding.workWeek);
      if (isClosed) {
        info.el.style.backgroundColor = "rgba(241, 209, 209, 0.5)";
      }
    },
  };

  schedules: ScheduleExport[] = [];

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
    private holidayService: HolidayService
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";

    this.filterForm = this.fb.group({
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
      59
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
    this.schedulesLoaded = false;
    this.holidaysLoaded = false;
    this.getSchedules();
    this.getHolidays();
  }

  ngOnInit(): void {
    this.filterForm = this.fb.group({
      employee: ["", Validators.required],
      regionInput: ["all"],
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getStatusOrDateColor(
    status: string | undefined,
    date: Date | string | undefined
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

  getSchedules() {
    this.isLoading = true;
    this.companyManager.getUnassignedEmployees(this.currentFilter).subscribe({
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

  handleDateClick(arg: any) {}

  handleEventClick(arg: any) {}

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

  onRegionChange() {
    const selectedValue = this.filterForm.get("regionInput")?.value;
    if (selectedValue && selectedValue === "all") {
      this.currentFilter.regionId = undefined;
    } else {
      this.currentFilter.regionId = selectedValue.id;
    }
    this.schedulesLoaded = false;
    this.holidaysLoaded = false;
    this.getSchedules();
    this.getHolidays();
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
    this.calendarOptions.events = this.schedules.flatMap((day: any) => {
      const currentDate = new Date(`${day.date}T20:00:00Z`);
      const dateStr = currentDate.toLocaleDateString("fr-CA");

      // Skip days off and holidays
      if (isDayOff(currentDate, this.branding.workWeek) || this.holidayMap.has(dateStr)) {
        return [];
      }

      return day.employees.map((employee: any) => {
        let taskColor = employee.isService
          ? this.getStatusOrDateColor(
              employee.statusType,
              employee.serviceEndDate
            )
          : "green";

        return {
          title: `* ${employee.firstName} ${employee.lastName}`,
          start: this.convertToLocalDate(day.date),
          allDay: true,
          backgroundColor: "transparent",
          borderColor: "transparent",
          textColor: taskColor,
          extendedProps: {
            status: employee.statusType,
            phase: employee.phaseName,
            employee: `${employee.employeeFirstName} ${employee.employeeLastName}`,
            percentage: employee.percentage,
            remarks: employee.remarks,
            companyId: employee.companyId,
            isLeave: employee.isLeave,
            leaveTypeName: employee.leaveTypeName,
            leaveType: employee.leaveType,
            isHoliday: false,
          },
        };
      });
    });

    // Add holiday events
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
          padding: "4px",
        },
      })
    );

    this.calendarOptions.events = [
      ...this.calendarOptions.events,
      ...holidayEvents,
    ];

    // Force calendar update
    setTimeout(() => {
      this.calendarComponent?.getApi()?.render();
      this.isLoading = false;
    });
  }
}
