import { SelectionModel } from "@angular/cdk/collections";
import { NgIf, CommonModule } from "@angular/common";
import { Component, inject } from "@angular/core";
import {
  ReactiveFormsModule,
  FormGroup,
  FormBuilder,
  Validators,
  FormsModule,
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
import {
  BreadcrumbComponent,
  BreadcrumbItemComponent,
  FormModule,
} from "@coreui/angular";
import { FullCalendarModule } from "@fullcalendar/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { timeAgo } from "../../../../../app/common/date.format";
import { EventBusService } from "../../../../../app/common/event-bus-service";
import { Pagination } from "../../../../../app/model/company-service";
import { Employee } from "../../../../../app/model/employe";
import { Region } from "../../../../../app/model/region";
import { AuthService } from "../../../../../app/views/auth/auth.service";
import { EmployeeService } from "../../../../../app/views/employees/employee.service";
import { RegionService } from "../../../../../app/views/regions/region.service";
import {
  EmployeeAvailability,
  EmployeeAvailabilityResponse,
} from "../../../../model/employe";
import { Location } from "@angular/common";
import { AvailabilityEditModalComponent } from "./availability-edit-modal/availability-edit-modal.component";
import { ConfirmDialogComponent } from "../../../confirm-dialog/confirm-dialog.component";

@Component({
  selector: "app-employee-availability-history",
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
    FormsModule,
  ],
  templateUrl: "./employee-availability-history.component.html",
  styleUrl: "./employee-availability-history.component.scss",
})
export class EmployeeAvailabilityHistoryComponent {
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
  availabilityData: EmployeeAvailability[] = [];
  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];

  editingLogId: number | null = null;
  editStartTime: string = "";
  editEndTime: string = "";
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    private authService: AuthService,
    private regionService: RegionService,
    private location: Location,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";

    this.filterForm = this.fb.group({
      regionInput: ["all"],
      selectedDate: [new Date()],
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

    this.loadAvailabilityHistory();
  }

  ngOnInit(): void {}

  closeAlert() {
    this.alertMessage = null;
  }

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  hasSelection() {
    return this.selection.hasValue() === true;
  }

  loadAvailabilityHistory(): void {
    this.isLoading = true;

    const selectedDate = this.filterForm.get("selectedDate")?.value;

    this.employeeService
      .getEmployeeAvailabilityHistory(this.regionId, selectedDate)
      .subscribe({
        next: (response) => {
          this.availabilityData = response.data || [];
          this.isLoading = false;
        },
        error: (error) => {
          console.error(error);
          this.availabilityData = [];
          this.alertMessage =
            error.message || "Failed to load availability history";
          this.isLoading = false;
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
      this.loadAvailabilityHistory();
    } else {
      this.regionId = selectedValue.id;
      this.loadAvailabilityHistory();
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

  getTotalDurationFormatted(employee: any): string {
    if (!employee?.availabilityLogs || employee.availabilityLogs.length === 0) {
      return "0m";
    }

    // Sum all durationMinutes
    const totalMinutes = employee.availabilityLogs.reduce(
      (sum: number, log: any) => {
        return sum + (log.durationMinutes || 0);
      },
      0,
    );

    if (totalMinutes === 0) {
      return "0m";
    }

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours > 0 && minutes > 0) {
      return `${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else {
      return `${minutes}m`;
    }
  }

  goBackToAvailableEmployees() {
    this.location.back();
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

  startEdit(log: any) {
    const dialogConfig: any = {
      maxWidth: `${this.maxWidth}px`,
      maxHeight: "90vh",
      data: { availability: log },
    };
    const dialogRef = this.dialog.open(
      AvailabilityEditModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        setTimeout(() => {
          this.loadAvailabilityHistory();
        }, 100);
      }
    });

    // this.editingLogId = log.logId;
    // this.editStartTime = new Date(log.startTime).toISOString().slice(0, 16); // datetime-local format
    // this.editEndTime = log.endTime
    //   ? new Date(log.endTime).toISOString().slice(0, 16)
    //   : "";
  }

  // Save edited log
  saveEdit(log: any) {
    if (!this.editStartTime) {
      this.alertMessage = "Start time is required";
      return;
    }

    const startTime = new Date(this.editStartTime);
    const endTime = this.editEndTime ? new Date(this.editEndTime) : undefined;

    this.isLoading = true;

    this.employeeService
      .updateEmployeeStatusLog(log.logId, startTime, endTime)
      .subscribe({
        next: () => {
          this.alertMessage = "Record updated successfully";
          this.editingLogId = null;
          this.loadAvailabilityHistory(); // Refresh
        },
        error: (err) => {
          this.alertMessage = err.message || "Failed to update record";
          this.isLoading = false;
        },
      });
  }

  cancelEdit() {
    this.editingLogId = null;
  }

  deleteLog(logId?: number | string) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete the log?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.delete(logId);
      }
    });
  }

  delete(logId?: number | string) {
    this.isLoading = true;

    this.employeeService.deleteEmployeeStatusLog(logId).subscribe({
      next: () => {
        this.alertMessage = "Record deleted successfully";
        this.loadAvailabilityHistory();
      },
      error: (err) => {
        this.alertMessage = err.message || "Failed to delete record";
        this.isLoading = false;
      },
    });
  }
}
