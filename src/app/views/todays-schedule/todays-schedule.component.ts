import { NgIf, CommonModule } from "@angular/common";
import { Component, ElementRef, inject, ViewChild } from "@angular/core";
import { MatCardModule } from "@angular/material/card";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Pagination } from "../../model//company-service";
import { Employee } from "../../model/employe";
import { ScheduleFilterRequest } from "../../model/schedule-filter-request";
import { MatExpansionModule } from "@angular/material/expansion";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from "@angular/forms";
import { map, Observable, startWith } from "rxjs";
import { Company } from "../../model/company";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
import _ from "lodash";
import { MatDialog } from "@angular/material/dialog";

import { dateRangeValidator } from "../../common/validator";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";

import { Router } from "@angular/router";
import { timeAgo } from "../../common/date.format";

import { CompanyManager } from "../companies/company.manager";
import { EmployeeService } from "../employees/employee.service";

import { Schedule } from "../../model/schedule";
import { Region } from "../../model/region";
import { RegionService } from "../regions/region.service";
import { AuthService } from "../auth/auth.service";
import { Filter } from "../../model/filter";
import { convertMinutesToTime } from "../../common/time";
import * as XLSX from "xlsx";
import { ExportScheduleModalComponent } from "./export-schedule/export-schedule-modal.component";

@Component({
  selector: "app-todays-schedule",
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
    MatIcon,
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
  ],
  templateUrl: "./todays-schedule.component.html",
  styleUrl: "./todays-schedule.component.scss",
})
export class TodaysScheduleComponent {
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild("regionInout") regionInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  filterForm: FormGroup;
  isFilterPanelOpen = false;
  schedules: Schedule[] = [];
  isLoading = false;
  displayedColumns: string[] = ["name", "client", "remarks", "timeSpend"];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];

  filter: ScheduleFilterRequest;
  currentFilter: ScheduleFilterRequest;
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();

  employees: Employee[] = [];
  filteredEmployees: Observable<Employee[]> = new Observable<Employee[]>();
  selectedEmployees: Employee[] = [];

  get employeeInputControl(): FormControl {
    return this.filterForm?.get("employeeInput") as FormControl;
  }

  dialog = inject(MatDialog);
  role: string | null = null;
  employeeId: string | null = "-1";
  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 999999,
  };

  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 999999,
  };

  pageIndex = 0;

  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;

  isSidebarOpen: boolean = false;
  regions: Region[] = [];
  isLoadingEmployees = false;

  appliedFilters: Filter[] = [];
  showSelectedFilters = false;

  groupedSchedules: GroupedSchedules = {};
  employeesWithoutSchedules: Employee[] = [];
  showView: boolean = true;
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private employeeService: EmployeeService,
    private regionService: RegionService,
    private authService: AuthService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.filter = {
      employees: [],
      date: null,
    };
    this.currentFilter = this.filter;

    this.filterForm = this.fb.group(
      {
        regionInput: ["all"],
        employeeInput: [""],
        companyInput: [""],
        startDate: new FormControl(null),
      },
      { validators: dateRangeValidator() },
    );

    // this.sidebarService.sidebarState$.subscribe((state: ISidebarAction) => {
    //   this.isSidebarOpen = state.visible == true;
    //   this.maxHeight = window.innerHeight - 100;
    //   this.maxWidth = this.isSidebarOpen
    //     ? window.innerWidth - 550
    //     : window.innerWidth - 200;
    // });

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
  }

  ngOnInit(): void {
    this.filterForm = this.fb.group(
      {
        regionInput: ["all"],
        employeeInput: [""],
        date: new FormControl(null),
      },
      { validators: dateRangeValidator() },
    );
    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });
    this.currentFilter = { ...this.filter };

    this.getSchedules();
    this.getEmployeeWithoutSchedules();
    if (this.isSuperAdmin()) {
      this.loadRegions();
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.getEmployees();
    }
  }

  getEmployees() {
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  private _filterEmployees(value: string | Employee): Employee[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (
      typeof value === "object" &&
      value !== null &&
      "firstName" in value
    ) {
      filterValue = `${(value as Employee).firstName} ${
        (value as Employee).lastName
      }`.toLowerCase();
    } else {
      filterValue = "";
    }

    return this.employees.filter((employee) =>
      `${employee.firstName} ${employee.lastName}`
        .toLowerCase()
        .includes(filterValue),
    );
  }

  removeEmployee(employee: Employee): void {
    const index = this.selectedEmployees.indexOf(employee);

    if (index >= 0) {
      this.selectedEmployees.splice(index, 1);
    }
    this.currentFilter = this.getCurrentFilterValues();
    if (this.selectedEmployees.length <= 0) {
      this.currentFilter.employees = [];
    }
  }

  selectEmployee(event: MatAutocompleteSelectedEvent): void {
    const value = event.option.value;

    if (value === "ALL") {
      this.selectedEmployees = [...this.employees];
    } else {
      const selectedEmployee = this.employees.find(
        (emp) =>
          `${emp.firstName} ${emp.lastName}`.trim() ===
          event.option.viewValue.trim(),
      );
      if (
        selectedEmployee &&
        !this.selectedEmployees.includes(selectedEmployee)
      ) {
        this.selectedEmployees.push(selectedEmployee);
      }
    }
    // const selectedEmployee = this.employees.find(
    //   (employee) =>
    //     `${employee.firstName} ${employee.lastName}`.trim() ===
    //     event.option.viewValue.trim()
    // );
    // if (
    //   selectedEmployee &&
    //   !this.selectedEmployees.includes(selectedEmployee)
    // ) {
    //   this.selectedEmployees.push(selectedEmployee);
    // }

    if (this.employeeInput && this.employeeInput.nativeElement) {
      this.employeeInputControl.setValue("");
      this.employeeInput.nativeElement.value = "";
      this.employeeInput?.nativeElement.blur();
      this.employeeInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  isEmployeeSelected(employee: Employee): boolean {
    return this.selectedEmployees.some((e) => e.id === employee.id);
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getSchedules() {
    this.isLoading = true;

    this.companyManager
      .getAllSchedules(this.currentFilter, this.pagination)
      .subscribe({
        next: (schedules) => {
          this.schedules = schedules.data || [];
          this.pagination = schedules.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.groupedSchedules = {};
          this.groupSchedulesByEmployee(this.schedules);
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  getEmployeeWithoutSchedules(selectedDate?: string | null) {
    this.companyManager.getEmployeesWithoutScheuldes(selectedDate).subscribe({
      next: (employees) => {
        this.employeesWithoutSchedules = employees;
      },
      error: () => {},
    });
  }

  togglePanel() {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
  }

  applyFilter() {
    this.showSelectedFilters = true;
    this.isFilterPanelOpen = false;
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.currentFilter = this.getCurrentFilterValues();
    this.getAppliedFilters();
    this.getSchedules();
    this.getEmployeeWithoutSchedules(this.currentFilter.date);
  }

  getCurrentFilterValues(): ScheduleFilterRequest {
    const employees = this.selectedEmployees
      .map((employee) => employee.id)
      .filter((id) => id !== undefined) as string[];
    return {
      regions: this.currentFilter.regions,
      employees: employees,
      date: this.filterForm?.get("date")?.value || null,
    };
  }

  isFilterChanged(): boolean {
    return _.isEqual(this.currentFilter, this.filter);
  }

  clearFilter() {
    this.showSelectedFilters = false;
    this.filterForm?.reset({
      regionInput: "all",
      employeeInput: "",
      date: null,
    });

    this.selectedEmployees = [];

    this.filter.employees = [];

    this.currentFilter = { ...this.filter };
    this.getAppliedFilters();
    this.getSchedules();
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
    }
    this.getSchedules();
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
    this.selectedEmployees = [];
    if (selectedValue && selectedValue === "all") {
      this.currentFilter.regions = [];
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.currentFilter.regions = [];
      // this.currentFilter.regions?.push(selectedValue.id);
      this.getEmployeesBasedOnRegion(selectedValue.id);
    }
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() === "superadmin";
  }

  getEmployeesBasedOnRegion(regionId: number | null) {
    this.isLoadingEmployees = true;
    this.isLoading = true;
    this.employeeService.getAllEmployeesBasedOnRegion(regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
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

  groupSchedulesByEmployee(schedules: Schedule[]): void {
    schedules?.forEach((schedule) => {
      const employeeId = schedule.employeeId;
      if (!this.groupedSchedules[employeeId ?? ""]) {
        this.groupedSchedules[employeeId ?? ""] = [];
      }
      this.groupedSchedules[employeeId ?? ""].push(schedule);
    });
  }

  getTotalTimeSpend(employeeId?: string): string {
    let timeSpend = "";
    const schedules: Schedule[] = this.groupedSchedules[employeeId ?? ""] || [];
    const totalMinutes = schedules.reduce((acc, schedule) => {
      const timeInMinutes =
        typeof schedule.timeSpendInMinutes === "string"
          ? parseInt(schedule.timeSpendInMinutes, 10)
          : schedule.timeSpendInMinutes || 0;

      return acc + timeInMinutes;
    }, 0);

    timeSpend = convertMinutesToTime(totalMinutes);
    return timeSpend;
  }

  getAppliedFilters(): Filter[] {
    this.appliedFilters = [];

    if (this.currentFilter.regions && this.currentFilter.regions.length > 0) {
      let regionFilter: string[] = [];
      this.currentFilter.regions.forEach((regionId) => {
        const region = this.regions.find((reg) => reg.id === regionId);
        if (region) {
          regionFilter.push(region.name ?? "");
        }
      });
      let filter = { key: "Regions", value: regionFilter };
      this.appliedFilters.push(filter);
    }

    if (
      this.currentFilter.employees &&
      this.currentFilter.employees.length > 0
    ) {
      let employeeFilter: string[] = [];
      this.currentFilter.employees.forEach((employeeId) => {
        const employee = this.employees.find((emp) => emp.id === employeeId);
        if (employee) {
          employeeFilter.push(employee.firstName ?? "");
        }
      });
      let filter = { key: "Employees", value: employeeFilter };
      this.appliedFilters.push(filter);
    }

    return this.appliedFilters;
  }

  getEmployeeNames(): string {
    return this.employeesWithoutSchedules
      .map((employee) => `${employee.firstName} ${employee.lastName}`)
      .join(", ");
  }

  closeView() {
    this.showView = false;
  }

  notifyEmptySchedules() {
    if (this.isSuperAdmin()) {
      this.notifyAdmins();
    } else {
      this.notifyEmployees();
    }
  }

  notifyAdmins() {
    this.isLoading = true;
    this.companyManager.reportToAdmin().subscribe({
      next: () => {
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      },
    });
  }

  notifyEmployees() {
    this.isLoading = true;
    this.companyManager.reportToEmployee().subscribe({
      next: () => {
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      },
    });
  }

  exportEmployeeSchedule() {
    const dialogConfig: any = {
      maxWidth: `${this.maxWidth}px`,
      panelClass: "custom-modal-class",
      data: { regions: this.regions, employees: this.employees },
    };

    const dialogRef = this.dialog.open(
      ExportScheduleModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {});
  }
}

export interface GroupedSchedules {
  [employeeId: string]: Schedule[];
}

interface ScheduleExportData {
  company: string;
  service: string;
  employee: string;
  timeSpend: string;
}
