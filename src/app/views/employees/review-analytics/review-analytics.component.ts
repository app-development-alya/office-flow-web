import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { NgIf, CommonModule } from "@angular/common";
import { Component, ElementRef, ViewChild } from "@angular/core";
import {
  FormsModule,
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  FormBuilder,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatButtonToggleModule } from "@angular/material/button-toggle";
import { MatCardModule } from "@angular/material/card";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatDialog } from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { MatSelectModule } from "@angular/material/select";
import { MatSlideToggle } from "@angular/material/slide-toggle";
import { MatTooltipModule } from "@angular/material/tooltip";
import { RouterLink, Router } from "@angular/router";
import { IconModule } from "@coreui/icons-angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Observable, startWith, map } from "rxjs";
import { Company } from "src/app/model/company";
import { Pagination } from "src/app/model/company-service";
import { Employee } from "src/app/model/employe";
import { Region } from "src/app/model/region";
import {
  ServiceDashboardResponse,
  ServiceTimeTracking,
  ServiceCount,
  ServiceDashboardRow,
  CategoryCount,
} from "src/app/model/service-dashboard";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { DashboardService } from "../../home/dashboard.service";
import { RegionService } from "../../regions/region.service";
import { ServiceRemarksDialogComponent } from "../employee-analytics/service-remarks.component";
import { EmployeeService } from "../employee.service";
import * as XLSX from "xlsx";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { Status } from "src/app/model/service";

@Component({
  selector: "app-review-analytics",
  standalone: true,
  imports: [
    NgIf,
    MatFormFieldModule,
    CommonModule,
    MatCardModule,
    NgbAlertModule,
    MatProgressBarModule,
    MatSelectModule,
    MatGridListModule,
    FormsModule,
    IconModule,
    MatIconModule,
    MatInputModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    MatTooltipModule,
    MatPaginatorModule,
    MatDatepickerModule,
    MatAutocompleteModule,
    MatChipsModule,
    RouterLink,
    MatSlideToggle,
    BreadcrumbItemComponent,
    BreadcrumbComponent,
  ],
  templateUrl: "./review-analytics.component.html",
  styleUrl: "./review-analytics.component.scss",
})
export class ReviewAnalyticsComponent {
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  alertMessage: string | null = null;
  isLoading = false;
  isLoadingEmployees = false;

  role: string | null = null;
  dashboard: ServiceDashboardResponse | null = null;
  filterForm: FormGroup;
  companies: Company[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();
  selectedCompanies: Company[] = [];
  statuses: Status[] = [];

  readonly statusOptions = [
    { label: "To do", value: "TODO" },
    { label: "In progress", value: "INPROGRESS" },
    { label: "Completed", value: "COMPLETED" },
  ];

  readonly tierLabels: { key: keyof ServiceTimeTracking; label: string }[] = [
    { key: "partner", label: "Partner" },
    { key: "manager", label: "Manager" },
    { key: "staff", label: "Staff" },
  ];

  employees: Employee[] = [];
  regions: Region[] = [];

  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 99999,
  };

  page = 1;
  pageSize = 99999;

  viewMode: "category" | "service" = "service";

  setViewMode(mode: "category" | "service"): void {
    this.viewMode = mode;
  }

  private readonly categoryPalette: { bg: string; text: string }[] = [
    { bg: "#eef2ff", text: "#001c4c" },
    { bg: "#ecfdf5", text: "#047857" },
    { bg: "#fdf2f8", text: "#be185d" },
    { bg: "#fffbeb", text: "#b45309" },
    { bg: "#eff6ff", text: "#1d4ed8" },
    { bg: "#f5f3ff", text: "#6d28d9" },
  ];

  categoryColorMap = new Map<string | number, { bg: string; text: string }>();

  getCategoryColor(categoryId: string | null) {
    return (
      this.categoryColorMap.get(categoryId ?? "uncategorized") ??
      this.categoryPalette[0]
    );
  }

  getServiceColor(serviceId: string) {
    return this.serviceColorMap.get(serviceId) ?? this.categoryPalette[0];
  }

  private buildServiceColorMap(services: ServiceCount[]): void {
    this.serviceColorMap = new Map();
    services.forEach((s, i) => {
      this.serviceColorMap.set(
        s.service.id,
        this.categoryPalette[i % this.categoryPalette.length],
      );
    });
  }

  isExporting = false;

  get companyInputControl(): FormControl {
    return this.filterForm?.get("companyInput") as FormControl;
  }

  totalAllocated = 0;
  totalSpend = 0;
  selectedStatuses: Status[] = [];
  statusInputControl = new FormControl("");
  filteredStatuses!: Observable<Status[]>;
  @ViewChild("statusInput") statusInput!: ElementRef<HTMLInputElement>;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private dashboardService: DashboardService,
    private employeeService: EmployeeService,
    private regionService: RegionService,
    private dialog: MatDialog,
    private companyService: CompanyManager,
    private router: Router,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;

    this.filterForm = this.fb.group({
      employees: [[]],
      categories: [[]], // new
      statuses: [["TODO", "INPROGRESS"]],
      regionInput: ["all"],
      dateFrom: [""],
      dateTo: [""],
      services: [[]],
      companyInput: [""],
      overdueOnly: [false],
    });

    if (this.isSuperAdmin()) {
      this.loadEmployees();
    }

    this.loadCompanies();
    this.loadServiceStatuses();
  }

  ngOnInit(): void {
    if (this.isSuperAdmin()) {
      this.fetchDashboard();
    } else {
      this.fetchDashboard(true);
    }

    this.filteredStatuses = this.statusInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this.filterStatuses(value)),
    );
  }

  private filterStatuses(value: string | Status | null): Status[] {
    const filterValue = typeof value === "string" ? value.toLowerCase() : "";
    return this.statuses.filter(
      (status) =>
        status.name.toLowerCase().includes(filterValue) &&
        !this.selectedStatuses.some((s) => s.id === status.id),
    );
  }

  selectStatus(event: MatAutocompleteSelectedEvent): void {
    const status: Status = event.option.value;
    if (!this.selectedStatuses.some((s) => s.id === status.id)) {
      this.selectedStatuses.push(status);
    }
    this.statusInputControl.setValue("");
    this.statusInput.nativeElement.value = "";
    this.onFilterChange(true);
  }

  removeStatus(status: Status): void {
    this.selectedStatuses = this.selectedStatuses.filter(
      (s) => s.id !== status.id,
    );
    this.onFilterChange(true);
  }

  isSuperAdmin(): boolean {
    return (
      this.role === "superadmin" ||
      this.role === "accountingadmin" ||
      this.role === "proadmin"
    );
  }

  isAdmin(): boolean {
    return this.role === "admin" || this.role === "restrictedadmin";
  }

  isEmployee(): boolean {
    return this.role === "employee" || this.role === "restrictedemployee";
  }

  onRegionChange(): void {
    const selected = this.filterForm.get("regionInput")?.value;
    this.filterForm.get("employees")?.setValue([]);
    if (!selected || selected === "all") {
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.getEmployeesBasedOnRegion(selected.id);
    }
    this.onFilterChange(true);
  }

  getEmployeesBasedOnRegion(regionId: number | null): void {
    this.isLoadingEmployees = true;
    this.employeeService.getAllEmployeesBasedOnRegion(regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
        this.isLoadingEmployees = false;
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.isLoadingEmployees = false;
      },
    });
  }

  loadRegions(): void {
    this.regionService.getRegions(this.regionPagination).subscribe({
      next: (regions) => (this.regions = regions.data || []),
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadEmployees(): void {
    this.isLoadingEmployees = true;
    this.employeeService
      .getEmployeesBasedOnRole(["admin", "restrictedadmin"])
      .subscribe({
        next: (employees) => {
          this.employees = employees.data || [];
          this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
            startWith(""),
            map((value) => this._filterEmployees(value)),
          );
          this.isLoadingEmployees = false;
        },
        error: (error) => {
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
          this.isLoadingEmployees = false;
        },
      });
  }

  onFilterChange(isTopFilterChange: boolean = false): void {
    this.page = 1;
    this.fetchDashboard(isTopFilterChange);
  }

  onStatusToggle(value: string): void {
    const current: string[] = this.filterForm.get("statuses")?.value || [];
    const next = current.includes(value)
      ? current.filter((s) => s !== value)
      : [...current, value];
    this.filterForm.get("statuses")?.setValue(next);
    this.onFilterChange(true);
  }

  isStatusSelected(value: string): boolean {
    return (this.filterForm.get("statuses")?.value || []).includes(value);
  }

  onPageChange(event: PageEvent): void {
    this.page = event.pageIndex + 1;
    this.pageSize = event.pageSize;
    this.fetchDashboard();
  }

  private buildFilter(): any {
    const raw = this.filterForm.value;
    let employee = raw.employees?.length ? raw.employees : undefined;
    return {
      employees:
        this.isEmployee() || this.isAdmin()
          ? [this.authService.user?.employeeId]
          : employee,
      categories: raw.categories?.length ? raw.categories : undefined, // new
      services: raw.services?.length ? raw.services : undefined,
      statuses: raw.statuses?.length ? raw.statuses : undefined,
      regions:
        this.isSuperAdmin() && raw.regionInput && raw.regionInput !== "all"
          ? [raw.regionInput.id]
          : undefined,
      startDate: raw.dateFrom || undefined,
      endDate: raw.dateTo || undefined,
      companies: this.selectedCompanies.map((company) => company.id ?? ""),
      overdueOnly: raw.overdueOnly,
      hasReviewer: true,
      statusNames: this.selectedStatuses.map((status) => status.name),
    };
  }

  fetchDashboard(isTopFilterChange: boolean = false): void {
    this.isLoading = true;
    this.dashboardService
      .getServiceDashboard({
        filter: this.buildFilter(),
        summaryFilter: this.buildFilter(),
        isTopFilterChange,
        page: this.page,
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.dashboard = res;
          let totals = this.getTotalTime(res.data as [ServiceDashboardRow]);
          this.totalAllocated = totals.allocated;
          this.totalSpend = totals.logged;
          this.buildCategoryColorMap(res.summary.byCategory);
          this.buildServiceColorMap(res.summary.byService);
          this.isLoading = false;
        },
        error: (error) => {
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
          this.isLoading = false;
        },
      });
  }

  loadServiceStatuses(): void {
    this.isLoading = true;
    this.companyService
      .getServiceStatuses(
        [],
        ["MR Review", "MR Correction", "PR Review", "PR Correction"],
      )
      .subscribe({
        next: (res) => {
          this.statuses = this.dedupeStatuses(res);
          this.filteredStatuses = this.statusInputControl.valueChanges.pipe(
            startWith(""),
            map((value) => this.filterStatuses(value)),
          );
          this.isLoading = false;
        },
        error: (error) => {
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
          this.isLoading = false;
        },
      });
  }

  private normalizeStatusName(name: string): string {
    return name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  }

  private dedupeStatuses(statuses: Status[]): Status[] {
    const seen = new Set<string>();
    return statuses.filter((status) => {
      const key = this.normalizeStatusName(status.name);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  getTotalTracking(row: ServiceDashboardRow): {
    allocated: number;
    logged: number;
  } {
    const t = row.timeTracking;
    return {
      allocated: t.manager.allocatedMinutes,
      logged: t.manager.loggedMinutes,
    };
  }

  getVariancePct(allocatedMinutes: number, loggedMinutes: number): number {
    if (allocatedMinutes <= 0) return loggedMinutes > 0 ? 100 : 0;
    return Math.min(Math.round((loggedMinutes / allocatedMinutes) * 100), 100);
  }

  getVarianceStatus(
    allocatedMinutes: number,
    loggedMinutes: number,
  ): "under" | "near" | "over" {
    if (allocatedMinutes <= 0) return loggedMinutes > 0 ? "over" : "under";
    const ratio = loggedMinutes / allocatedMinutes;
    if (ratio > 1) return "over";
    if (ratio >= 0.8) return "near";
    return "under";
  }

  formatMinutes(minutes: number): string {
    if (!minutes) return "0h";
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }

  // How many multiples of the allocated budget were logged, once over 100%. Capped at 3.
  getOverTier(allocatedMinutes: number, loggedMinutes: number): number {
    if (allocatedMinutes <= 0) return loggedMinutes > 0 ? 3 : 0;
    const ratio = loggedMinutes / allocatedMinutes;
    if (ratio <= 1) return 0;
    return Math.min(Math.floor(ratio), 3);
  }

  private sumRemarkSnapshot(remark: any): {
    loggedAtRemark: number;
    allocatedAtRemark: number;
  } {
    const n = (v: string | number | undefined) => Number(v) || 0;
    return {
      loggedAtRemark:
        n(remark.timeSpendManager) +
        n(remark.timeSpendPartner) +
        n(remark.timeSpendStaff),
      allocatedAtRemark:
        n(remark.timeAllocatedManager) +
        n(remark.timeAllocatedPartner) +
        n(remark.timeAllocatedStaff),
    };
  }

  isJustifiedOverage(row: ServiceDashboardRow): boolean {
    if (!row.remarks.count || !row.remarks.latest) return false;

    const { logged } = this.getTotalTracking(row);
    const { loggedAtRemark } = this.sumRemarkSnapshot(row.remarks.latest);

    // A remark only covers overage up to the point it was filed.
    // If more time has been logged since, it's unexplained again → red.
    return logged <= loggedAtRemark;
  }

  getRowHealthStatus(
    row: ServiceDashboardRow,
  ): "healthy" | "explained" | "unexplained" {
    const { allocated, logged } = this.getTotalTracking(row);
    const overBudget = this.getVarianceStatus(allocated, logged) === "over";
    const overdue = this.isOverdue(row);

    if (!overBudget && !overdue) return "healthy";

    if (overBudget) return "unexplained";
    return "healthy";
  }

  getVarianceMeta(row: ServiceDashboardRow): {
    allocated: number;
    logged: number;
    status: "under" | "near" | "over";
    healthStatus: "healthy" | "explained" | "unexplained";
    pctLabel: string;
    classes: string[];
  } {
    const { allocated, logged } = this.getTotalTracking(row);

    const status = this.getVarianceStatus(allocated, logged);
    const healthStatus = this.getRowHealthStatus(row);

    const pctLabel =
      allocated <= 0
        ? logged > 0
          ? "No budget"
          : "0%"
        : `${Math.round((logged / allocated) * 100)}%`;

    const classes = [`variance-${healthStatus}`]; // variance-healthy | variance-explained | variance-unexplained
    if (status === "over") {
      const tier = this.getOverTier(allocated, logged);
      classes.push(`variance-${healthStatus}-tier-${tier}`);
    }

    return { allocated, logged, status, healthStatus, pctLabel, classes };
  }

  getTotalTime(rows: [ServiceDashboardRow]): {
    allocated: number;
    logged: number;
  } {
    let totalAllocated = 0;
    let totalLogged = 0;

    rows.forEach((row) => {
      const { allocated, logged } = this.getTotalTracking(row);
      totalAllocated += allocated;
      totalLogged += logged;
    });
    return { allocated: totalAllocated, logged: totalLogged };
  }

  getReviewerTime(reviewerId: string | null): string {
    let totalAllocated = 0;
    let totalLogged = 0;

    const rows =
      this.dashboard?.data?.filter((row) => row.reviewer?.id === reviewerId) ||
      [];
    rows.forEach((row) => {
      const { allocated, logged } = this.getTotalTracking(row);
      totalAllocated += allocated;
      totalLogged += logged;
    });
    return `${this.formatMinutes(totalLogged)} / ${this.formatMinutes(totalAllocated)}`;
  }

  getDueDateStatus(
    row: ServiceDashboardRow,
  ): "healthy" | "explained" | "unexplained" {
    if (!this.isOverdue(row)) return "healthy";
    return "unexplained";
  }

  isOverdue(row: ServiceDashboardRow): boolean {
    if (row.status?.type === "COMPLETED") return false;
    return new Date(row.endDate) < new Date(new Date().toDateString());
  }

  getTotalsVarianceStatus(): "under" | "near" | "over" {
    return this.getVarianceStatus(this.totalAllocated, this.totalSpend);
  }

  getTotalsPctLabel(): string {
    if (this.totalAllocated <= 0) {
      return this.totalSpend > 0 ? "No budget" : "0%";
    }
    return `${Math.round((this.totalSpend / this.totalAllocated) * 100)}%`;
  }

  openRemarks(event: Event, row: ServiceDashboardRow): void {
    event.stopImmediatePropagation();
    const ref = this.dialog.open(ServiceRemarksDialogComponent, {
      width: "100vh",
      data: {
        companyServiceId: row.id,
        serviceNumber: row.serviceNumber,
        serviceName: row.service?.name,
        companyName: row.company?.name,
      },
    });
    ref.afterClosed().subscribe((didAddRemark: boolean) => {
      if (didAddRemark) this.fetchDashboard();
    });
  }

  private buildCategoryColorMap(categories: CategoryCount[]): void {
    this.categoryColorMap = new Map();
    categories.forEach((c, i) => {
      this.categoryColorMap.set(
        c.category.id ?? "uncategorized",
        this.categoryPalette[i % this.categoryPalette.length],
      );
    });
  }
  getVisibleCategories(
    categories: CategoryCount[],
    limit = 3,
  ): CategoryCount[] {
    return categories.slice(0, limit);
  }

  getHiddenCategoryCount(categories: CategoryCount[], limit = 3): number {
    return Math.max(categories.length - limit, 0);
  }

  toggleEmployeeSelection(employeeId: string | null): void {
    const wasSelected = this.isEmployeeSelected(employeeId);
    this.setEmployeeSelected(employeeId, !wasSelected);
    if (wasSelected) {
      this.pruneCategoryAndServiceContributions(employeeId);
    }
    this.onFilterChange(false);
  }

  isEmployeeSelected(employeeId?: string | null): boolean {
    return (this.filterForm.get("employees")?.value || []).includes(employeeId);
  }

  get hasSummarySelections(): boolean {
    return (
      (this.filterForm.get("employees")?.value || []).length > 0 ||
      (this.filterForm.get("categories")?.value || []).length > 0 ||
      (this.filterForm.get("services")?.value || []).length > 0 ||
      this.selectedCompanies.length > 0 ||
      this.selectedStatuses.length > 0 ||
      this.filterForm.get("dateFrom")?.value ||
      this.filterForm.get("dateTo")?.value
    );
  }

  clearSummarySelections(): void {
    this.filterForm.get("employees")?.setValue([]);
    this.filterForm.get("categories")?.setValue([]);
    this.filterForm.get("services")?.setValue([]);
    this.filterForm.get("dateFrom")?.setValue(null);
    this.filterForm.get("dateTo")?.setValue(null);
    this.selectedCategoryIds.clear();
    this.selectedServiceIds.clear();
    this.categoryContributors.clear();
    this.serviceContributors.clear();
    this.selectedCompanies = [];
    this.topSelectedEmployeeIds = [];
    this.selectedStatuses = [];
    this.onFilterChange(true);
  }

  exportServiceDashboardToExcel(isTopFilterChange: boolean = false): void {
    if (!this.dashboard) return;

    const totalRecords = this.dashboard.pagination.totalRecords ?? 99999;
    if (totalRecords === 0) {
      this.buildAndDownloadWorkbook([]);
      return;
    }
    this.isExporting = true;
    this.dashboardService
      .getServiceDashboard({
        filter: this.buildFilter(),
        summaryFilter: this.buildSummaryFilter(),
        isTopFilterChange,
        page: 1,
        pageSize: totalRecords,
      })
      .subscribe({
        next: (res) => {
          this.isExporting = false;
          this.buildAndDownloadWorkbook(res.data);
        },
        error: (error) => {
          this.isExporting = false;
          this.alertMessage =
            error.message || "Couldn't export right now, try again.";
        },
      });
  }

  private buildAndDownloadWorkbook(rows: ServiceDashboardRow[]): void {
    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    const summary = this.dashboard?.summary;
    const dateStamp = new Date().toISOString().slice(0, 10);

    const dateFrom = this.filterForm.get("dateFrom")?.value;
    const dateTo = this.filterForm.get("dateTo")?.value;
    const overviewRows: any[][] = [
      [
        "Active services (filtered)",
        this.dashboard?.pagination.totalRecords ?? 0,
      ],
      ["Employees with active work", summary?.byEmployee.length ?? 0],
      [
        "Statuses",
        (this.filterForm.get("statuses")?.value || []).join(", ") || "All",
      ],
    ];

    if (dateFrom || dateTo) {
      overviewRows.push([
        "Date range (end date)",
        `${dateFrom ? this.formatDateForFilter(dateFrom) : "—"} to ${dateTo ? this.formatDateForFilter(dateTo) : "—"}`,
      ]);
    }

    const addSheet = (
      sheetName: string,
      title: string,
      headers: string[],
      dataRows: any[][],
      colWidths: number[],
    ) => {
      const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);
      XLSX.utils.sheet_add_aoa(ws, [[title]], { origin: "A1" });
      XLSX.utils.sheet_add_aoa(ws, [headers], { origin: "A2" });
      XLSX.utils.sheet_add_aoa(ws, dataRows, { origin: "A3" });
      ws["!merges"] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } },
      ];
      ws["!cols"] = colWidths.map((wch) => ({ wch }));
      XLSX.utils.book_append_sheet(workbook, ws, sheetName);
    };

    addSheet(
      "Overview",
      `Review Dashboard — ${dateStamp}`,
      ["Metric", "Value"],
      overviewRows,
      [28, 30],
    );

    addSheet(
      "By Employee",
      "Services by Employee",
      ["Employee", "Total Services", "Categories", "Services"],
      (summary?.byEmployee ?? []).map((e) => [
        `${e.employee.firstName} ${e.employee.lastName}`,
        e.totalServices,
        e.categories
          .map((c) => `${c.category.name} (${c.totalServices})`)
          .join(", "),
        e.services
          .map((s) => `${s.service.name} (${s.totalServices})`)
          .join(", "),
      ]),
      [24, 14, 40, 40],
    );

    addSheet(
      "By Category",
      "Services by Category",
      ["Category", "Total Services"],
      (summary?.byCategory ?? []).map((c) => [
        c.category.name,
        c.totalServices,
      ]),
      [26, 14],
    );

    addSheet(
      "By Service",
      "Services by Service Type",
      ["Service", "Total Services"],
      (summary?.byService ?? []).map((s) => [s.service.name, s.totalServices]),
      [30, 14],
    );

    addSheet(
      "Services",
      `Service List — ${dateStamp}`,
      [
        "Service",
        "Company",
        "Reviewer",
        "Employee",
        "Status",
        "End Date",
        "Overdue",
        "Allocated",
        "Logged",
        "Variance %",
      ],
      rows.map((row) => {
        const totals = this.getTotalTracking(row);
        return [
          row.service?.name ?? "—",
          row.company?.name ?? "—",
          row.reviewer
            ? `${row.reviewer.firstName} ${row.reviewer.lastName}`
            : "Unassigned",
          row.employee
            ? `${row.employee.firstName} ${row.employee.lastName}`
            : "Unassigned",
          row.status?.name ?? "To do",
          row.endDate ? new Date(row.endDate).toLocaleDateString() : "—",
          this.isOverdue(row) ? "Yes" : "No",
          this.formatMinutes(totals.allocated),
          this.formatMinutes(totals.logged),
          this.getVariancePct(totals.allocated, totals.logged),
        ];
      }),
      [26, 22, 20, 20, 14, 12, 10, 12, 12, 12],
    );

    XLSX.writeFile(workbook, `service-dashboard_${dateStamp}.xlsx`);
  }

  private formatDateForFilter(value: any): string | undefined {
    if (!value) return undefined;
    const date: Date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) return undefined;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  filteredEmployees!: Observable<Employee[]>;
  employeeInputControl = new FormControl("");
  separatorKeysCodes: number[] = [ENTER, COMMA];
  @ViewChild("employeeInput") employeeInput!: ElementRef<HTMLInputElement>;

  get selectedEmployeeObjects(): Employee[] {
    const selectedIds: string[] = this.filterForm.get("employees")?.value || [];
    return this.employees.filter((e) => e.id && selectedIds.includes(e.id));
  }
  private _filterEmployees(value: string | Employee | null): Employee[] {
    const search = (typeof value === "string" ? value : "").toLowerCase();
    return this.employees.filter(
      (e) =>
        !this.isEmployeeSelected(e.id ?? null) &&
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(search),
    );
  }

  selectEmployee(event: MatAutocompleteSelectedEvent): void {
    const value = event.option.value;
    if (value === "ALL") {
      this.employees
        .filter((e) => e.id && !this.isEmployeeSelected(e.id))
        .forEach((e) => {
          this.setEmployeeSelected(e.id!, true);
          this.topSelectedEmployeeIds.push(e.id!);
        });
    } else {
      const employee = value as Employee;
      if (employee.id && !this.isEmployeeSelected(employee.id)) {
        this.setEmployeeSelected(employee.id, true);
        this.topSelectedEmployeeIds.push(employee.id);
      }
    }
    this.employeeInputControl.setValue("");
    if (this.employeeInput?.nativeElement)
      this.employeeInput.nativeElement.value = "";
    this.onFilterChange(true);
  }

  removeEmployee(employee: Employee): void {
    if (employee.id) {
      this.setEmployeeSelected(employee.id, false);
      this.pruneCategoryAndServiceContributions(employee.id);
      this.topSelectedEmployeeIds = this.topSelectedEmployeeIds.filter(
        (id) => id !== employee.id,
      );
    }
    this.employeeInputControl.setValue(this.employeeInputControl.value);
    this.onFilterChange(true);
  }

  private setEmployeeSelected(
    employeeId: string | null,
    selected: boolean,
  ): void {
    const control = this.filterForm.get("employees");
    const current: (string | null)[] = control?.value || [];
    const has = current.includes(employeeId);
    if (selected && !has) {
      control?.setValue([...current, employeeId]);
    } else if (!selected && has) {
      control?.setValue(current.filter((id) => id !== employeeId));
    }
  }

  showMoreFilters = false;

  toggleMoreFilters(): void {
    this.showMoreFilters = !this.showMoreFilters;
  }

  get activeMoreFiltersCount(): number {
    let count = 0;
    if (this.filterForm.get("dateFrom")?.value) count++;
    if (this.filterForm.get("dateTo")?.value) count++;
    if ((this.filterForm.get("companies")?.value || []).length) count++;
    return count;
  }

  loadCompanies() {
    this.companyService.getAllCompanies().subscribe({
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

    this.onFilterChange(true);
  }

  removeCompany(company: Company): void {
    this.companyInput?.nativeElement?.blur(); // event.stopImmediatePropagation();
    const index = this.selectedCompanies.indexOf(company);

    if (index >= 0) {
      this.selectedCompanies.splice(index, 1);
    }
    if (this.selectedCompanies.length <= 0) {
    }

    this.onFilterChange(true);
  }

  onOpenModal(event: Event, companyService: ServiceDashboardRow) {
    event.stopImmediatePropagation();
    const url = `companies/${companyService.company?.id}/service/${companyService.id}`;
    this.router.navigate([url], {
      state: {
        companyService: companyService,
        employees: this.employees,
        isFromReviewersList: true,
      },
    });
  }

  serviceColorMap = new Map<string, { bg: string; text: string }>();

  topSelectedEmployeeIds: (string | null)[] = [];

  private buildSummaryFilter(): any {
    const raw = this.filterForm.value;
    return {
      employees: this.topSelectedEmployeeIds.length
        ? this.topSelectedEmployeeIds
        : undefined,
      statuses: raw.statuses?.length ? raw.statuses : undefined,
      regions:
        this.isSuperAdmin() && raw.regionInput && raw.regionInput !== "all"
          ? [raw.regionInput.id]
          : undefined,
      startDate: raw.dateFrom || undefined,
      endDate: raw.dateTo || undefined,
      companies: this.selectedCompanies.map((c) => c.id ?? ""),
      // deliberately no categories / services — those are detail-only
    };
  }

  private selectedCategoryKeys = new Set<string>();
  private selectedServiceKeys = new Set<string>();

  private chipKey(
    employeeId: string | null | undefined,
    id: string | number | null,
  ): string {
    return `${employeeId ?? "global"}::${id}`;
  }

  private expandedEmployeeIds = new Set<string>();

  toggleEmployeeExpand(employeeId: string | null): void {
    const key = employeeId ?? "unassigned";
    this.expandedEmployeeIds.has(key)
      ? this.expandedEmployeeIds.delete(key)
      : this.expandedEmployeeIds.add(key);
  }

  isEmployeeExpanded(employeeId: string | null): boolean {
    return this.expandedEmployeeIds.has(employeeId ?? "unassigned");
  }

  getVisibleItems<T>(items: T[], employeeId: string | null, limit = 3): T[] {
    return this.isEmployeeExpanded(employeeId) ? items : items.slice(0, limit);
  }

  getHiddenItemCount<T>(
    items: T[],
    employeeId: string | null,
    limit = 3,
  ): number {
    return this.isEmployeeExpanded(employeeId)
      ? 0
      : Math.max(items.length - limit, 0);
  }

  private selectedCategoryIds = new Set<string>();
  private selectedServiceIds = new Set<string>();

  // tracks which employee(s) "own" a selection, so removing that employee
  // can clean it up. "global" = added from the Breakdown panel, not tied to any employee.
  private categoryContributors = new Map<string, Set<string>>();
  private serviceContributors = new Map<string, Set<string>>();

  toggleCategorySelection(
    categoryId: string | null,
    employeeId?: string | null,
  ): void {
    if (categoryId === null) return;
    const owner = employeeId ?? "global";
    const contributors =
      this.categoryContributors.get(categoryId) ?? new Set<string>();
    const ownerAlreadyContributed = contributors.has(owner);

    if (ownerAlreadyContributed) {
      contributors.delete(owner);
      if (contributors.size === 0) {
        this.categoryContributors.delete(categoryId);
        this.selectedCategoryIds.delete(categoryId);
      } else {
        this.categoryContributors.set(categoryId, contributors);
      }
    } else {
      contributors.add(owner);
      this.categoryContributors.set(categoryId, contributors);
      this.selectedCategoryIds.add(categoryId);
    }

    this.filterForm
      .get("categories")
      ?.setValue(Array.from(this.selectedCategoryIds));
    if (employeeId !== undefined) this.setEmployeeSelected(employeeId, true);
    this.onFilterChange(false);
  }

  isCategorySelected(
    categoryId: string | null,
    employeeId?: string | null,
  ): boolean {
    if (categoryId === null) return false;
    if (employeeId !== undefined) {
      // employee-row chip: only lit if selected AND this employee is currently checked
      return (
        this.selectedCategoryIds.has(categoryId) &&
        this.isEmployeeSelected(employeeId)
      );
    }
    // Breakdown panel chip: only lit if it was explicitly toggled from here
    return this.categoryContributors.get(categoryId)?.has("global") ?? false;
  }

  toggleServiceSelection(serviceId: string, employeeId?: string | null): void {
    const owner = employeeId ?? "global";
    const contributors =
      this.serviceContributors.get(serviceId) ?? new Set<string>();
    const ownerAlreadyContributed = contributors.has(owner);

    if (ownerAlreadyContributed) {
      // this specific clicker is removing their own contribution
      contributors.delete(owner);
      if (contributors.size === 0) {
        this.serviceContributors.delete(serviceId);
        this.selectedServiceIds.delete(serviceId);
      } else {
        this.serviceContributors.set(serviceId, contributors);
      }
    } else {
      // this clicker is opting in — doesn't wipe out anyone else's contribution
      contributors.add(owner);
      this.serviceContributors.set(serviceId, contributors);
      this.selectedServiceIds.add(serviceId);
    }

    this.filterForm
      .get("services")
      ?.setValue(Array.from(this.selectedServiceIds));
    if (employeeId !== undefined) this.setEmployeeSelected(employeeId, true);
    this.onFilterChange(false);
  }

  isServiceSelected(serviceId: string, employeeId?: string | null): boolean {
    if (employeeId !== undefined) {
      return (
        this.selectedServiceIds.has(serviceId) &&
        this.isEmployeeSelected(employeeId)
      );
    }
    return this.serviceContributors.get(serviceId)?.has("global") ?? false;
  }

  private pruneCategoryAndServiceContributions(
    employeeId: string | null,
  ): void {
    for (const [categoryId, owners] of Array.from(
      this.categoryContributors.entries(),
    )) {
      if (owners.has(employeeId as any)) {
        owners.delete(employeeId as any);
        if (owners.size === 0) {
          this.categoryContributors.delete(categoryId);
          this.selectedCategoryIds.delete(categoryId);
        }
      }
    }
    for (const [serviceId, owners] of Array.from(
      this.serviceContributors.entries(),
    )) {
      if (owners.has(employeeId as any)) {
        owners.delete(employeeId as any);
        if (owners.size === 0) {
          this.serviceContributors.delete(serviceId);
          this.selectedServiceIds.delete(serviceId);
        }
      }
    }
    this.filterForm
      .get("categories")
      ?.setValue(Array.from(this.selectedCategoryIds));
    this.filterForm
      .get("services")
      ?.setValue(Array.from(this.selectedServiceIds));
  }

  resetMoreFilters(): void {
    this.filterForm.patchValue(
      { dateFrom: null, dateTo: null },
      { emitEvent: false },
    );
    this.selectedStatuses = [];
    this.selectedCompanies = [];
    this.onFilterChange(true);
  }
}
