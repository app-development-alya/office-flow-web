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
import { CompanyService, Pagination } from "../../model/company-service";
import { ServiceFilterRequest } from "../../model/service-filter-request";
import { MatExpansionModule } from "@angular/material/expansion";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { map, Observable, startWith, timestamp } from "rxjs";
import { Company } from "../../model/company";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
import _ from "lodash";
import { MatDialog } from "@angular/material/dialog";
import { ScheduleModalComponent } from "./schedule-modal/schedule-modal.component";
import { Status } from "../../model/service";

import { dateRangeValidator } from "../../common/validator";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";

import { ServiceCategory } from "../../model/service-category";
import { Router } from "@angular/router";
import { timeAgo } from "../../common/date.format";
import { AuthService } from "../auth/auth.service";

import { CompanyManager } from "../companies/company.manager";

import { MatCheckboxModule } from "@angular/material/checkbox";
import { SelectionModel } from "@angular/cdk/collections";
import { MatTabsModule } from "@angular/material/tabs";
import { Schedule } from "../../model/schedule";
import { convertMinutesToTime } from "../../common/time";
import { endOfWeek, startOfToday, endOfMonth } from "date-fns";

@Component({
  selector: "app-my-schedule",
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
    MatCheckboxModule,
    MatTabsModule,
  ],
  templateUrl: "./my-schedule.component.html",
  styleUrl: "./my-schedule.component.scss",
})
export class MyScheduleComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("categoryInput") categoryInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  filterForm: FormGroup;
  taskForm: FormGroup;
  isFilterPanelOpen = false;
  isNewTaskPanelOpen = false;
  services: CompanyService[] = [];
  schedules: Schedule[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "select",
    "name",
    "fromDate",
    "toDate",
    "startDate",
    "endDate",
    "employee",
    "status",
  ];

  displayedColumnForSchedule: string[] = [
    "name",
    "fromDate",
    "toDate",
    "startDate",
    "endDate",
    "status",
    "remarks",
    "timeSpend",
    "actions",
  ];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedCompanies: Company[] = [];

  filter: ServiceFilterRequest;
  currentFilter: ServiceFilterRequest;
  companies: Company[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();

  categories: ServiceCategory[] = [];
  filteredCategories: Observable<ServiceCategory[]> = new Observable<
    ServiceCategory[]
  >();
  selectedCategories: ServiceCategory[] = [];

  statuses: Status[] = [
    { name: "To Do", type: "TODO" },
    { name: "In Progress", type: "INPROGRESS" },
    { name: "Completed", type: "COMPLETED" },
  ];
  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: Status[] = [];
  isEndingThisWeek?: boolean = false;
  isEndingThisMonth?: boolean = false;

  get categoryInputControl(): FormControl {
    return this.filterForm?.get("categoryInput") as FormControl;
  }

  get companyInputControl(): FormControl {
    return this.filterForm?.get("companyInput") as FormControl;
  }
  get statusInputControl(): FormControl {
    return this.filterForm?.get("statusInput") as FormControl;
  }

  dialog = inject(MatDialog);
  role: string | null = null;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 5,
  };

  pageIndex = 0;
  selection = new SelectionModel<any>(true, []);
  selectedCompany?: string;
  employeeId: string | null = "-1";

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private authService: AuthService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;

    this.filter = {
      categories: [],
      employees: [],
      companies: [],
      startDate: null,
    };

    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";
    if (!this.isSuperAdmin() && !this.isAdmin()) {
      this.filter.employees?.push(this.employeeId!);
    }

    this.currentFilter = this.filter;

    this.filterForm = this.fb.group(
      {
        companyInput: [""],
        startDate: new FormControl(null),
      },
      { validators: dateRangeValidator() },
    );

    this.taskForm = this.fb.group({
      description: [null, [Validators.required]],
      companyInput: [null, [Validators.required]],
      remarks: [{ value: "", disabled: true }],
      timeSpend: [null, Validators.pattern("^([0-9]+h)?([0-9]+m)?$")],
    });
  }

  ngOnInit(): void {
    this.filterForm = this.fb.group(
      {
        categoryInput: [""],
        companyInput: [""],
        statusInput: [""],
        startDate: new FormControl(null),
        endDate: new FormControl(null),
      },
      { validators: dateRangeValidator() },
    );
    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });
    this.currentFilter = { ...this.filter };

    this.loadCompanies();
    this.getCategories();
    this.getServices();
    this.getSchedules();

    this.filteredStatuses = this.statusInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterStatuses(value)),
    );
  }

  loadCompanies() {
    this.companyManager.getAllCompanies().subscribe({
      next: (companies) => {
        this.companies = companies.data || [];
        this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterCompanies(value)),
        );
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
      },
    });
  }

  getCategories() {
    this.companyManager.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.filteredCategories = this.categoryInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterCategories(value)),
        );
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  private _filterCompanies(value: string | Company): Company[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as Company).name.toLowerCase();
    } else {
      filterValue = "";
    }

    return this.companies.filter((company) =>
      company.name?.toLowerCase().includes(filterValue),
    );
  }

  selectCompany(event: MatAutocompleteSelectedEvent): void {
    const selectedCompany = this.companies.find(
      (company) => company.name.trim() === event.option.viewValue.trim(),
    );

    if (selectedCompany && !this.selectedCompanies.includes(selectedCompany)) {
      this.selectedCompanies.push(selectedCompany);
    }
    if (this.companyInput && this.companyInput.nativeElement) {
      this.companyInputControl.setValue("");
      this.companyInput.nativeElement.value = "";
      this.companyInput?.nativeElement.blur();
      this.companyInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeCompany(company: Company): void {
    this.companyInput?.nativeElement?.blur(); // event.stopImmediatePropagation();
    const index = this.selectedCompanies.indexOf(company);

    if (index >= 0) {
      this.selectedCompanies.splice(index, 1);
    }
    if (this.selectedCompanies.length <= 0) {
      this.currentFilter.companies = [];
    }
  }

  private _filterStatuses(value: string | Status): Status[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "type" in value) {
      filterValue = (value as Status).name?.toLowerCase() || "";
    } else {
      filterValue = "";
    }
    return this.statuses.filter((status) =>
      status.name?.toLowerCase().includes(filterValue),
    );
  }

  selectStatus(event: MatAutocompleteSelectedEvent): void {
    const selectedStatus = this.statuses.find(
      (status) =>
        status.name?.toLowerCase().trim() ===
        event.option.viewValue.toLowerCase().trim(),
    );

    if (selectedStatus && !this.selectedStatuses.includes(selectedStatus)) {
      this.selectedStatuses.push(selectedStatus);
    }
    if (this.statusInput && this.statusInput.nativeElement) {
      this.statusInputControl.setValue("");
      this.statusInput.nativeElement.value = "";
      this.statusInput?.nativeElement.blur();
      this.statusInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeStatus(status: Status): void {
    this.statusInput?.nativeElement?.blur(); // event.stopImmediatePropagation();
    const index = this.selectedStatuses.indexOf(status);

    if (index >= 0) {
      this.selectedStatuses.splice(index, 1);
    }
    if (this.selectedStatuses.length <= 0) {
      this.currentFilter.statuses = [];
    }
  }

  private _filterCategories(
    value: string | ServiceCategory,
  ): ServiceCategory[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as ServiceCategory).name.toLowerCase();
    } else {
      filterValue = "";
    }

    return this.categories.filter((category) =>
      category.name?.toLowerCase().includes(filterValue),
    );
  }

  removeCategory(category: ServiceCategory): void {
    const index = this.selectedCategories.indexOf(category);

    if (index >= 0) {
      this.selectedCategories.splice(index, 1);
    }
    this.currentFilter = this.getCurrentFilterValues();
    if (this.selectedCategories.length <= 0) {
      this.currentFilter.employees = [];
    }
  }

  selectCategory(event: MatAutocompleteSelectedEvent): void {
    const selectedCategory = this.categories.find(
      (category) => category.name.trim() === event.option.viewValue.trim(),
    );

    if (
      selectedCategory &&
      !this.selectedCategories.includes(selectedCategory)
    ) {
      this.selectedCategories.push(selectedCategory);
    }
    if (this.categoryInput && this.categoryInput.nativeElement) {
      this.categoryInputControl.setValue("");
      this.categoryInput.nativeElement.value = "";
      this.categoryInput?.nativeElement.blur();
      this.categoryInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getServices() {
    this.isLoading = true;
    this.companyManager
      .getAllCompanyServices(this.currentFilter, this.pagination)
      .subscribe({
        next: (companyServices) => {
          this.services = companyServices.data || [];
          this.pagination = companyServices.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  togglePanel() {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
  }

  toggleTaskPanel() {
    this.isNewTaskPanelOpen = !this.isNewTaskPanelOpen;
  }

  applyFilter() {
    this.isFilterPanelOpen = false;
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.currentFilter = this.getCurrentFilterValues();
    this.selection.clear();
    this.getServices();
  }

  compareStartAndEndDates() {
    const startDate = this.filterForm.get("startDate")?.value;
    const endDate = this.filterForm.get("endDate")?.value;

    let isStartAndEndDateValid =
      !startDate || !endDate || new Date(startDate) <= new Date(endDate);

    if (!isStartAndEndDateValid) {
      this.filterForm.get("startDate")?.setErrors({ dateInvalid: true });
      this.filterForm.get("endDate")?.setErrors({ dateInvalid: true });
    } else {
      this.filterForm.get("startDate")?.setErrors(null);
      this.filterForm.get("endDate")?.setErrors(null);
    }
  }

  getCurrentFilterValues(): ServiceFilterRequest {
    let currentEmployee: string[] = [];
    if (!this.isSuperAdmin()) {
      currentEmployee.push(this.employeeId!);
    }
    return {
      employees: currentEmployee,
      startDate: this.filterForm?.get("startDate")?.value || null,
      endDate: this.filterForm?.get("endDate")?.value || null,
      companies: this.selectedCompanies
        .map((company) => company.id)
        .filter((id) => id !== undefined) as string[],
      statuses: this.selectedStatuses
        .map((status) => status.type)
        .filter((type) => type !== undefined) as string[],
      categories: this.selectedCategories
        .map((category) => category.id)
        .filter((id) => id !== undefined) as string[],
    };
  }

  isFilterChanged(): boolean {
    if (this.filter.isEndingThisMonth || this.filter.isEndingThisWeek) {
      return false;
    } else return _.isEqual(this.currentFilter, this.filter);
  }

  clearFilter() {
    this.filterForm?.reset({
      companyInput: "",
      statusInput: "",
      startDate: null,
      endDate: null,
      employee: null,
    });

    this.selection.clear();
    this.selectedCompanies = [];

    this.selectedStatuses = [];
    this.filter.isEndingThisMonth = undefined;
    this.filter.isEndingThisWeek = undefined;
    this.filter.isEndingThisMonthWithStatus = undefined;
    this.filter.isEndingThisWeekWithStatus = undefined;

    this.currentFilter = { ...this.filter };
    this.getServices();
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
    this.getServices();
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

  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.services.length;
    return numSelected === numRows;
  }

  selectAll() {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.services.forEach((row) => this.selection.select(row));
    }
  }

  hasSelection() {
    return this.selection.hasValue() === true;
  }

  addNewTask() {
    this.addToTask();
  }

  getSchedules() {
    this.isLoading = true;
    this.companyManager.getMySchedules().subscribe({
      next: (schedules) => {
        this.schedules = schedules || [];
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  addToSchedule() {
    const companyServiceIds = this.selection.selected.map(
      (service) => service.id,
    );
    this.isLoading = true;
    this.companyManager
      .addToSchedules(companyServiceIds, this.employeeId ?? "", startOfToday())
      .subscribe({
        next: () => {
          this.selection.clear();
          this.getSchedules();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  addToTask() {
    this.isLoading = true;
    let task = this.taskForm.value;
    const selectedCompany = this.taskForm.get("companyInput")?.value;
    this.companyManager
      .addToTask(
        task.description,
        selectedCompany.id,
        selectedCompany.name,
        task.remarks,
        this.employeeId ?? "",
        startOfToday(),
        task.timeSpend,
      )
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.isNewTaskPanelOpen = false;
          this.taskForm.reset();
          this.getSchedules();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  editSchedule(id: number, remarks: string, timeSpend: string) {
    this.isLoading = true;
    this.companyManager.editSchedule(id, remarks, timeSpend).subscribe({
      next: () => {
        this.isLoading = false;
        this.getSchedules();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  deleteSchedule(event: Event, schedule: Schedule) {
    event.stopImmediatePropagation();
    this.isLoading = true;

    this.companyManager.deleteSchedule(schedule.id).subscribe({
      next: () => {
        this.isLoading = false;
        this.getSchedules();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  onCompanyChange() {
    const selectedValue = this.taskForm.get("companyInput")?.value;
    if (selectedValue && selectedValue === "Other") {
      this.taskForm.get("remarks")?.enable();
      this.taskForm.get("remarks")?.setValidators([Validators.required]);
    } else {
      this.taskForm.get("remarks")?.disable();
      this.taskForm.get("remarks")?.setValue("");
      this.taskForm.get("remarks")?.removeValidators([Validators.required]);
    }
    this.taskForm.get("remarks")?.updateValueAndValidity();
  }

  onOpenEditSchedule(event: Event, schedule: Schedule) {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
      data: schedule,
    };
    const dialogRef = this.dialog.open(ScheduleModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      if (result && schedule.id) {
        this.editSchedule(schedule.id, result.remarks, result.timeSpend);
      }
    });
  }

  getTotalTimeSpend(): string {
    let timeSpend = "";
    const totalMinutes = this.schedules.reduce((acc, schedule) => {
      const timeInMinutes =
        typeof schedule.timeSpendInMinutes === "string"
          ? parseInt(schedule.timeSpendInMinutes, 10)
          : schedule.timeSpendInMinutes || 0;

      return acc + timeInMinutes;
    }, 0);

    timeSpend = convertMinutesToTime(totalMinutes);

    return timeSpend;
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

  statusClass(statusType: any): string {
    switch (statusType) {
      case "TODO":
        return "status-todo";
      case "INPROGRESS":
        return "status-inprogress";
      case "COMPLETED":
        return "status-completed";
      default:
        return "";
    }
  }
}
