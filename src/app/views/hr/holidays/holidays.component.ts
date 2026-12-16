import { BrandingService } from "../../../common/services/branding-service";
import { isDayOff } from "../../../model/branding";
import { SelectionModel } from "@angular/cdk/collections";
import { NgIf, CommonModule } from "@angular/common";
import { Component, inject, ViewChild } from "@angular/core";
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
import { MatSelectModule, MatSelectChange } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import {
  FullCalendarModule,
  FullCalendarComponent,
} from "@fullcalendar/angular";
import { CalendarOptions } from "@fullcalendar/core";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { timeAgo } from "src/app/common/date.format";
import { Pagination } from "src/app/model/company-service";
import { CompanyServiceActivityLog } from "src/app/model/company-service-log";
import { Employee } from "src/app/model/employe";
import { Leave, LeaveSummary } from "src/app/model/leave";
import { Region } from "src/app/model/region";
import { AuthService } from "../../auth/auth.service";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { EmployeeService } from "../../employees/employee.service";
import { RegionService } from "../../regions/region.service";
import { LeaveActivityLogComponent } from "../employee-leave-summary/leave-activity-log/leave-activity-log.component";
import { EmployeeLeavesModalComponent } from "../employee-leaves/employee-leaves-modal/employee-leaves-modal.component";
import { HolidayService } from "./holiday-service";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import { HolidayFilterRequest } from "../../../model/holiday-filter-request";
import {
  Holiday,
  HolidayResponse,
  HolidaysResponse,
} from "src/app/model/holiday";
import { HolidayModalComponent } from "./holiday-modal/holiday-modal.component";

@Component({
  selector: "app-holidays",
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
  templateUrl: "./holidays.component.html",
  styleUrl: "./holidays.component.scss",
})
export class HolidaysComponent {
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

  filter: HolidayFilterRequest;
  currentFilter: HolidayFilterRequest;

  selection = new SelectionModel<any>(true, []);
  employeeId: string | null = null;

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
    eventClick: (arg) => this.editHoliday(arg),
    dayCellDidMount: (info) => {
      const isClosed = isDayOff(info.date, this.branding.workWeek);
      if (isClosed) {
        info.el.style.backgroundColor = "rgba(241, 209, 209, 0.5)";
      }
    },
  };

  holidays: HolidaysResponse[] = [];
  employees: Employee[] = [];

  selectedEmployee?: Employee | null;
  selectedRegion?: Region | null;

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

  leaveSummary: LeaveSummary[] = [];
  displayedColumns: string[] = ["leaveType", "total", "remaining", "taken"];
  logs: CompanyServiceActivityLog[] = [];
  showCalendar = false;
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private holidayService: HolidayService,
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
    this.getHolidays();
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

  getHolidays() {
    this.isLoading = true;
    this.holidayService.getHolidays(this.currentFilter).subscribe({
      next: (holidays) => {
        this.holidays = holidays.data || [];
        this.calendarOptions.events = this.holidays.flatMap((day: any) =>
          day.holidays.flatMap((holiday: any) => {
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
                  holiday: {},
                },
              },
            ];

            events.pop();

            let currentDate = new Date(holiday.startDate);
            let endDate = new Date(holiday.endDate);

            while (currentDate <= endDate) {
              if (!isDayOff(currentDate, this.branding.workWeek)) {
                let eventTitle = `${holiday.name}`;

                let leaveType = "";

                events.push({
                  title: `${eventTitle} ${leaveType ? ` - ${leaveType}` : ""}`,
                  start: currentDate.toLocaleDateString("fr-CA"),
                  allDay: true,

                  backgroundColor: "rgba(241, 209, 209, 0.5)",
                  borderColor: "rgba(241, 209, 209, 0.5)",
                  textColor: "#000000",
                  extendedProps: {
                    holiday: holiday,
                  },
                });
              }

              currentDate.setDate(currentDate.getDate() + 1);
            }

            return events;
          }),
        );

        setTimeout(() => {
          this.showCalendar = false;
          this.showCalendar = true;
        }, 0);

        this.isLoading = false;
      },
      error: (error) => {
        this.holidays = [];
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again later";
      },
    });
  }

  deleteEvent(event: any) {
    const leave = event.extendedProps.holiday as Holiday;

    this.openConfirmDialog(leave);
  }

  openConfirmDialog(holiday: Holiday): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete this holiday?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.deleteHoliday(holiday.id ?? "");
      }
    });
  }

  deleteHoliday(holidayId: string | number) {
    this.isLoading = true;
    this.holidayService.deleteHoliday(holidayId).subscribe({
      next: () => {
        this.getHolidays();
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
      this.getHolidays();
    }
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

  onRegionChange() {
    const selectedValue = this.filterForm.get("regionInput")?.value;
    this.selectedRegion = null;
    this.employeeId = null;
    this.currentFilter.employeeId = this.employeeId || undefined;
    this.leaveSummary = [];
    this.selectedEmployee = null;
  }

  editHoliday(arg: any) {
    let holiday = arg.event.extendedProps.holiday as Holiday;
    this.navigateToAddHoliday(holiday, true);
  }

  addHoliday() {
    this.navigateToAddHoliday();
  }

  navigateToAddHoliday(holiday?: Holiday, isEdit: boolean = false) {
    const dialogConfig: any = {
      maxWidth: `${this.maxWidth}px`,
      maxHeight: "90vh",
      data: { employee: this.employeeId, holiday: holiday, isEdit: isEdit },
    };
    const dialogRef = this.dialog.open(HolidayModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        setTimeout(() => {
          this.getHolidays();
        }, 100);
      }
    });
  }
}
