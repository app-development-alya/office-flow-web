import {
  NgIf,
  NgFor,
  CommonModule,
  DecimalPipe,
  AsyncPipe,
} from "@angular/common";
import { Component, OnInit, ViewChild, ElementRef } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatButtonToggleModule } from "@angular/material/button-toggle";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { MatSelectModule } from "@angular/material/select";
import { MatTooltipModule } from "@angular/material/tooltip";
import { ColComponent, RowComponent } from "@coreui/angular";
import { ChartData, ChartOptions } from "chart.js";
import { BaseChartDirective } from "ng2-charts";
import { Observable, forkJoin } from "rxjs";
import { map, startWith } from "rxjs/operators";
import { COMMA, ENTER } from "@angular/cdk/keycodes";

import { BirthdayRemainderComponent } from "../birthday-wish/birthday-remainder/birthday-remainder.component";
import { DashboardService } from "../home/dashboard.service";
import { Employee } from "../../model/employe";
import { LeadAnalyticsResponse } from "../../model/lead-analytics";
import { EmployeeService } from "../employees/employee.service";
import { AuthService } from "../auth/auth.service";
import { toUser } from "../../model/user";
import { EventBusService } from "../../common/event-bus-service";
import * as XLSX from "xlsx";
import { formatDate, formatDateToDMY } from "../../common/date.format";
import { Router } from "@angular/router";
import { MatDatepickerModule } from "@angular/material/datepicker";

const SOURCE_COLORS: Record<string, string> = {
  referral: "#3b82f6",
  website: "#10b981",
  "cold call": "#f59e0b",
  social: "#ec4899",
  event: "#8b5cf6",
  unknown: "#6b7280",
};

const TYPE_COLORS: Record<string, string> = {
  accounting: "#3b82f6",
  audit: "#10b981",
  tax: "#f59e0b",
  advisory: "#8b5cf6",
  proforma: "#ec4899",
  liquidation: "#6b7280",
};

export const AGING_BUCKET_DEFS = [
  { key: "fresh", label: "Fresh", range: "0–3 days", cls: "bucket-fresh" },
  {
    key: "followUp",
    label: "Follow Up",
    range: "4–7 days",
    cls: "bucket-followup",
  },
  {
    key: "overdue",
    label: "Overdue",
    range: "8–14 days",
    cls: "bucket-overdue",
  },
  {
    key: "critical",
    label: "Critical",
    range: "15–30 days",
    cls: "bucket-critical",
  },
  { key: "stale", label: "Stale", range: "31+ days", cls: "bucket-stale" },
] as const;

export type AgingBucketKey = (typeof AGING_BUCKET_DEFS)[number]["key"];

/** One period's filter state — reused for both Period A and Period B */
interface PeriodFilter {
  mode: "month" | "year" | "range";
  month: any;
  year: string;
  from: string;
  to: string;
}

@Component({
  selector: "app-lead-analytics-dashboard",
  standalone: true,
  imports: [
    ColComponent,
    RowComponent,
    NgIf,
    NgFor,
    CommonModule,
    DecimalPipe,
    AsyncPipe,
    MatFormFieldModule,
    MatInputModule,
    MatButtonToggleModule,
    MatButtonModule,
    MatSelectModule,
    MatChipsModule,
    MatAutocompleteModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    BaseChartDirective,
    FormsModule,
    ReactiveFormsModule,
    BirthdayRemainderComponent,
    MatDatepickerModule,
  ],
  templateUrl: "./marketing-dashboard.component.html",
  styleUrl: "./marketing-dashboard.component.scss",
})
export class MarketingDashboardComponent implements OnInit {
  // ── Loading ───────────────────────────────────────────────────────────────
  isLoading = false;
  isLeadAnalyticsLoading = false;
  isLoadingEmployees = false;
  alertMessage: string | null = null;

  // ── Analytics data ────────────────────────────────────────────────────────
  leadAnalytics: LeadAnalyticsResponse | null = null;

  // ── Compare mode ─────────────────────────────────────────────────────────
  compareMode = false;
  compareAnalytics: LeadAnalyticsResponse | null = null;

  /** Period A filter (current / primary) */
  periodA: PeriodFilter = {
    mode: "month",
    month: this.currentMonthObj(),
    year: String(new Date().getFullYear()),
    from: "",
    to: "",
  };

  /** Period B filter (comparison) — defaults to previous equivalent period */
  periodB: PeriodFilter = {
    mode: "month",
    month: null,
    year: String(new Date().getFullYear() - 1),
    from: "",
    to: "",
  };

  // ── Legacy single-filter aliases (keep template bindings working) ─────────
  get leadFilterMode() {
    return this.periodA.mode;
  }
  set leadFilterMode(v) {
    this.periodA.mode = v;
  }
  get leadFilterMonth() {
    return this.periodA.month;
  }
  set leadFilterMonth(v) {
    this.periodA.month = v;
  }
  get leadFilterYear() {
    return this.periodA.year;
  }
  set leadFilterYear(v) {
    this.periodA.year = v;
  }
  get leadFilterFrom() {
    return this.periodA.from;
  }
  set leadFilterFrom(v) {
    this.periodA.from = v;
  }
  get leadFilterTo() {
    return this.periodA.to;
  }
  set leadFilterTo(v) {
    this.periodA.to = v;
  }

  availableMonths: any[] = [
    { name: `January`, value: "01" },
    { name: `February`, value: "02" },
    { name: `March`, value: "03" },
    { name: `April`, value: "04" },
    { name: `May`, value: "05" },
    { name: `June`, value: "06" },
    { name: `July`, value: "07" },
    { name: `August`, value: "08" },
    { name: `September`, value: "09" },
    { name: `October`, value: "10" },
    { name: `November`, value: "11" },
    { name: `December`, value: "12" },
  ];

  availableYears: string[] = Array.from(
    { length: 12 },
    (_, i) => `${new Date().getFullYear() - i}`,
  );

  // ── Employee filter ───────────────────────────────────────────────────────
  employees: Employee[] = [];
  selectedEmployees: Employee[] = [];
  filteredEmployees!: Observable<Employee[]>;
  employeeInputControl = new FormControl("");
  separatorKeysCodes: number[] = [ENTER, COMMA];
  showAdvancedFilters = false;
  @ViewChild("employeeInput") employeeInput!: ElementRef<HTMLInputElement>;

  agingBucketDefs = AGING_BUCKET_DEFS;
  selectedAgingBucket: AgingBucketKey | null = null;

  get selectedAgingProposals() {
    if (!this.selectedAgingBucket || !this.leadAnalytics?.agingProposals)
      return [];
    return (
      this.leadAnalytics.agingProposals.buckets[this.selectedAgingBucket]
        ?.proposals ?? []
    );
  }

  // ── Derived maxima ────────────────────────────────────────────────────────
  get maxSourceCount(): number {
    const a = this.leadAnalytics?.leadsBySource?.map((s) => s.count) ?? [0];
    const b = this.compareAnalytics?.leadsBySource?.map((s) => s.count) ?? [0];
    return Math.max(...a, ...b, 1);
  }

  get maxCategoryRevenue(): number {
    const a = this.leadAnalytics?.revenueByCategory?.map((c) =>
      Number(c.revenue),
    ) ?? [0];
    const b = this.compareAnalytics?.revenueByCategory?.map((c) =>
      Number(c.revenue),
    ) ?? [0];
    return Math.max(...a, ...b, 1);
  }

  get maxLeadRevenue(): number {
    const a = this.leadAnalytics?.revenueByLead?.map((l) =>
      Number(l.revenue),
    ) ?? [0];
    const b = this.compareAnalytics?.revenueByLead?.map((l) =>
      Number(l.revenue),
    ) ?? [0];
    return Math.max(...a, ...b, 1);
  }

  get proposalStatusTotal(): number {
    return (
      this.leadAnalytics?.proposalStatusBreakdown?.reduce(
        (acc, s) => acc + s.count,
        0,
      ) ?? 0
    );
  }

  get compareProposalStatusTotal(): number {
    return (
      this.compareAnalytics?.proposalStatusBreakdown?.reduce(
        (acc, s) => acc + s.count,
        0,
      ) ?? 0
    );
  }

  // ── Doughnut charts ───────────────────────────────────────────────────────
  proposalStatusChartData: ChartData<"doughnut"> = { labels: [], datasets: [] };
  compareProposalStatusChartData: ChartData<"doughnut"> = {
    labels: [],
    datasets: [],
  };
  proposalStatusChartOptions: ChartOptions<"doughnut"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
  };

  role: string | null = null;
  employeeId: string | null = "-1";

  private readonly EMPLOYEE_MONTHLY_TARGET = 100000;

  // ── Constructor ────────────────────────────────────────────────────────────
  constructor(
    private dashboardService: DashboardService,
    private employeeService: EmployeeService,
    private authService: AuthService,
    private eventBus: EventBusService,
    private router: Router,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
  }

  ngOnInit(): void {
    this.periodA.month = this.currentMonthObj();
    this.periodB.month = this.prevMonthObj(); // ← add this line
    this.periodB.year = this.periodA.year; // ← and this, so year stays in sync
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";

    if (this.isSuperAdmin()) this.loadEmployees();
    this.fetchLeadAnalytics();
    if (this.authService.getUser() != undefined) this.getUserDetail();
  }

  // ── Compare toggle ────────────────────────────────────────────────────────
  toggleCompareMode(): void {
    this.compareMode = !this.compareMode;
    if (this.compareMode) {
      // Sync Period B mode to Period A mode for consistency
      this.periodB.mode = this.periodA.mode;
      this.fetchLeadAnalytics();
    } else {
      this.compareAnalytics = null;
    }
  }

  // ── Employee methods ──────────────────────────────────────────────────────
  loadEmployees(): void {
    this.isLoadingEmployees = true;
    this.employeeService.getEmployeesBasedOnRole(["marketingadmin"]).subscribe({
      next: (res) => {
        this.employees = res.data || [];
        this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
        this.isLoadingEmployees = false;
      },
      error: (error) => {
        this.alertMessage = error.message || "Failed to load employees.";
        this.isLoadingEmployees = false;
      },
    });
  }

  private _filterEmployees(value: string | Employee | null): Employee[] {
    const search = (typeof value === "string" ? value : "").toLowerCase();
    return this.employees.filter(
      (e) =>
        !this.isEmployeeSelected(e) &&
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(search),
    );
  }

  selectEmployee(event: MatAutocompleteSelectedEvent): void {
    const value = event.option.value;
    if (value === "ALL") {
      const unselected = this.employees.filter(
        (e) => !this.isEmployeeSelected(e),
      );
      this.selectedEmployees = [...this.selectedEmployees, ...unselected];
    } else {
      const employee = value as Employee;
      if (!this.isEmployeeSelected(employee)) {
        this.selectedEmployees = [...this.selectedEmployees, employee];
      }
    }
    this.employeeInputControl.setValue("");
    if (this.employeeInput?.nativeElement)
      this.employeeInput.nativeElement.value = "";
    this.fetchLeadAnalytics();
  }

  removeEmployee(employee: Employee): void {
    this.selectedEmployees = this.selectedEmployees.filter(
      (e) => e.id !== employee.id,
    );
    this.employeeInputControl.setValue(this.employeeInputControl.value);
    this.fetchLeadAnalytics();
  }

  isEmployeeSelected(employee: Employee): boolean {
    return this.selectedEmployees.some((e) => e.id === employee.id);
  }

  // ── Filter helpers ────────────────────────────────────────────────────────
  private currentMonthObj(): any {
    const now = new Date();
    const value = String(now.getMonth() + 1).padStart(2, "0");
    return (
      this.availableMonths?.find((m) => m.value === value) ?? {
        name: now.toLocaleString("default", { month: "long" }),
        value,
      }
    );
  }

  private prevMonthObj(): any {
    const now = new Date();
    const prev = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
    const value = String(prev + 1).padStart(2, "0");
    return (
      this.availableMonths?.find((m) => m.value === value) ?? {
        name: new Date(now.getFullYear(), prev).toLocaleString("default", {
          month: "long",
        }),
        value,
      }
    );
  }

  private currentMonthString(): string {
    return String(new Date().getMonth() + 1).padStart(2, "0");
  }

  onFilterModeChange(): void {
    if (this.compareMode) this.periodB.mode = this.periodA.mode;
    if (this.periodA.mode !== "range") this.fetchLeadAnalytics();
  }

  onBFilterModeChange(): void {
    if (this.periodB.mode !== "range") this.fetchLeadAnalytics();
  }

  private buildParamsForPeriod(
    p: PeriodFilter,
  ): Record<string, string | string[]> {
    const params: Record<string, string | string[]> = {};

    if (p.mode === "month") {
      params["month"] = `${p.year}-${p.month?.value}`; // kept for display/back-compat
      const { from, to } = this.monthRangeIso(p.year, p.month?.value);
      params["fromDate"] = from;
      params["toDate"] = to;
    } else if (p.mode === "year") {
      params["year"] = p.year; // kept for display/back-compat
      const { from, to } = this.yearRangeIso(p.year);
      params["fromDate"] = from;
      params["toDate"] = to;
    } else {
      if (p.from) params["fromDate"] = this.toStartOfDayIso(p.from);
      if (p.to) params["toDate"] = this.toEndOfDayIso(p.to);
    }

    if (this.selectedEmployees.length > 0) {
      params["employeeIds"] = this.selectedEmployees.map((e) => e.id ?? "");
    }
    if (!this.isSuperAdmin() && this.employeeId) {
      params["employeeIds"] = [this.employeeId];
    }

    return params;
  }

  /** month value is "01".."12" — local midnight of the 1st → local end-of-day of the last day, as UTC instants */
  private monthRangeIso(
    year: string,
    monthValue: string | undefined,
  ): { from: string; to: string } {
    const y = Number(year);
    const m = Number(monthValue ?? "1"); // 1-indexed
    const from = new Date(y, m - 1, 1, 0, 0, 0, 0);
    const to = new Date(y, m, 0, 23, 59, 59, 999); // day 0 of next month = last day of this month
    return { from: from.toISOString(), to: to.toISOString() };
  }

  private yearRangeIso(year: string): { from: string; to: string } {
    const y = Number(year);
    const from = new Date(y, 0, 1, 0, 0, 0, 0);
    const to = new Date(y, 11, 31, 23, 59, 59, 999);
    return { from: from.toISOString(), to: to.toISOString() };
  }

  /** p.from/p.to are "YYYY-MM-DD" strings from the date range picker */
  private toStartOfDayIso(dateStr: string): string {
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
  }

  private toEndOfDayIso(dateStr: string): string {
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
  }

  private buildParams(): Record<string, string | string[]> {
    return this.buildParamsForPeriod(this.periodA);
  }

  // ── Fetch ─────────────────────────────────────────────────────────────────
  fetchLeadAnalytics(): void {
    this.isLeadAnalyticsLoading = true;

    if (this.compareMode) {
      forkJoin({
        periodA: this.dashboardService.getLeadAnalytics(
          this.buildParamsForPeriod(this.periodA),
        ),
        periodB: this.dashboardService.getLeadAnalytics(
          this.buildParamsForPeriod(this.periodB),
        ),
      }).subscribe({
        next: ({ periodA, periodB }) => {
          this.leadAnalytics = periodA;
          this.compareAnalytics = periodB;
          this.buildProposalStatusChart();
          this.isLeadAnalyticsLoading = false;
        },
        error: (error) => {
          this.isLeadAnalyticsLoading = false;
          this.alertMessage = error.message ?? "Failed to load lead analytics.";
        },
      });
    } else {
      this.dashboardService.getLeadAnalytics(this.buildParams()).subscribe({
        next: (data) => {
          this.leadAnalytics = data;
          this.buildProposalStatusChart();
          this.isLeadAnalyticsLoading = false;
        },
        error: (error) => {
          this.isLeadAnalyticsLoading = false;
          this.alertMessage = error.message ?? "Failed to load lead analytics.";
        },
      });
    }
  }

  private buildProposalStatusChart(): void {
    const build = (breakdown: any[]): ChartData<"doughnut"> => {
      const approved =
        breakdown.find((s) => s.status === "Approved")?.count ?? 0;
      const pending = breakdown.find((s) => s.status === "Pending")?.count ?? 0;
      const rejected =
        breakdown.find((s) => s.status === "Rejected")?.count ?? 0;
      return {
        labels: ["Approved", "Pending", "Rejected"],
        datasets: [
          {
            data: [approved, pending, rejected],
            backgroundColor: ["#10b981", "#f59e0b", "#ef4444"],
            borderWidth: 0,
          },
        ],
      };
    };

    this.proposalStatusChartData = build(
      this.leadAnalytics?.proposalStatusBreakdown ?? [],
    );
    this.compareProposalStatusChartData = build(
      this.compareAnalytics?.proposalStatusBreakdown ?? [],
    );
  }

  // ── Comparison helpers ────────────────────────────────────────────────────

  /** Returns { delta, pct, direction } for any two numeric values */
  getDelta(
    current: number | string | undefined,
    compare: number | string | undefined,
  ): {
    delta: number;
    pct: number;
    direction: "up" | "down" | "flat";
  } {
    const a = Number(current ?? 0);
    const b = Number(compare ?? 0);
    const delta = a - b;
    const pct = b !== 0 ? Math.round((delta / b) * 100) : a > 0 ? 100 : 0;
    return {
      delta,
      pct,
      direction: delta > 0 ? "up" : delta < 0 ? "down" : "flat",
    };
  }

  formatDelta(
    delta: { delta: number; pct: number; direction: "up" | "down" | "flat" },
    isRevenue = false,
  ): string {
    const sign = delta.direction === "up" ? "+" : "";
    const value = isRevenue
      ? this.formatRevenue(Math.abs(delta.delta))
      : Math.abs(delta.delta).toLocaleString();
    return `${sign}${delta.direction === "down" ? "-" : ""}${value} (${sign}${delta.pct}%)`;
  }

  /** Find the comparison period's value for a given source */
  getCompareSourceCount(source: string): number {
    return (
      this.compareAnalytics?.leadsBySource?.find(
        (s) => s.source.toLowerCase() === source.toLowerCase(),
      )?.count ?? 0
    );
  }

  /** Find the comparison period's revenue for a given category */
  getCompareCategoryRevenue(category: string): number {
    return Number(
      this.compareAnalytics?.revenueByCategory?.find(
        (c) => c.category.toLowerCase() === category.toLowerCase(),
      )?.revenue ?? 0,
    );
  }

  getCompareStatusCount(status: "Approved" | "Pending" | "Rejected"): number {
    return (
      this.compareAnalytics?.proposalStatusBreakdown?.find(
        (s) => s.status === status,
      )?.count ?? 0
    );
  }

  /** Label for period B based on its filter settings */
  get periodBLabel(): string {
    if (this.periodB.mode === "month") {
      return `${this.periodB.month?.name ?? ""} ${this.periodB.year}`;
    }
    if (this.periodB.mode === "year") return this.periodB.year;
    const from = this.periodB.from ? formatDateToDMY(this.periodB.from) : "—";
    const to = this.periodB.to ? formatDateToDMY(this.periodB.to) : "—";
    return `${from} – ${to}`;
  }

  /** Label for period A */
  get periodALabel(): string {
    if (this.periodA.mode === "month") {
      return `${this.periodA.month?.name ?? ""} ${this.periodA.year}`;
    }
    if (this.periodA.mode === "year") return this.periodA.year;
    const from = this.periodA.from ? formatDateToDMY(this.periodA.from) : "—";
    const to = this.periodA.to ? formatDateToDMY(this.periodA.to) : "—";
    return `${from} – ${to}`;
  }

  // ── Display helpers ───────────────────────────────────────────────────────
  formatRevenue(value: number | string | undefined): string {
    const n = Number(value ?? 0);
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return `${n.toLocaleString()}`;
  }

  getBarPct(value: number | string, max: number): number {
    return max > 0 ? Math.round((Number(value ?? 0) / max) * 100) : 0;
  }

  getSourceColor(source: string): string {
    return SOURCE_COLORS[(source ?? "").toLowerCase()] ?? "#6b7280";
  }

  getTypeColor(type: string): string {
    return TYPE_COLORS[(type ?? "").toLowerCase()] ?? "#6b7280";
  }

  getStatusCount(status: "Approved" | "Pending" | "Rejected"): number {
    return (
      this.leadAnalytics?.proposalStatusBreakdown?.find(
        (s) => s.status === status,
      )?.count ?? 0
    );
  }

  getUserDetail() {
    this.authService.getUserDetail().subscribe({
      next: (response) => {
        const currentUser = this.authService.getUser();
        if (currentUser) {
          const user = toUser(response);
          currentUser.role = user.role;
          currentUser.employeeId = user.employeeId ?? "-1";
          this.authService.clearUser();
          this.authService.saveUser(currentUser);
          if (this.role !== user.role?.toLowerCase()) {
            this.eventBus.emit({ type: "UPDATE_NAV_ITEMS" });
          }
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  isSuperAdmin(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() == "hr&marketingadmin"
    );
  }

  isMarketingAdmin(): boolean {
    return this.role?.toLowerCase() == "marketingadmin";
  }

  onRangeDateChange(): void {
    if (this.periodA.from) {
      this.periodA.from = formatDate(this.periodA.from);
    }
    if (this.periodA.to) {
      this.periodA.to = formatDate(this.periodA.to);
    }

    if (this.periodA.from && this.periodA.to) {
      this.fetchLeadAnalytics();
    }
  }

  onBRangeDateChange(): void {
    if (this.periodB.from) {
      this.periodB.from = formatDate(this.periodB.from);
    }
    if (this.periodB.to) {
      this.periodB.to = formatDate(this.periodB.to);
    }

    if (this.periodB.from && this.periodB.to) {
      this.fetchLeadAnalytics();
    }
  }

  exportLeadAnalyticsToExcel(): void {
    const data = this.leadAnalytics;
    if (!data) return;

    const workbook: XLSX.WorkBook = XLSX.utils.book_new();

    const addSheet = (
      sheetName: string,
      title: string,
      headers: string[],
      rows: any[][],
      colWidths: number[],
    ) => {
      const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);
      XLSX.utils.sheet_add_aoa(ws, [[title]], { origin: "A1" });
      XLSX.utils.sheet_add_aoa(ws, [headers], { origin: "A2" });
      XLSX.utils.sheet_add_aoa(ws, rows, { origin: "A3" });
      ws["!merges"] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } },
      ];
      ws["!cols"] = colWidths.map((wch) => ({ wch }));
      XLSX.utils.book_append_sheet(workbook, ws, sheetName);
    };

    const fromA = formatDateToDMY(data.period.fromDate);
    const toA = formatDateToDMY(data.period.toDate);

    // ── COMPARE MODE ──────────────────────────────────────────────────────────
    if (this.compareMode && this.compareAnalytics) {
      const cmp = this.compareAnalytics;
      const fromB = formatDateToDMY(cmp.period.fromDate);
      const toB = formatDateToDMY(cmp.period.toDate);

      const fmtDelta = (a: number, b: number, isRevenue = false): string => {
        const d = this.getDelta(a, b);
        const sign =
          d.direction === "up" ? "+" : d.direction === "down" ? "-" : "";
        const abs = isRevenue
          ? this.formatRevenue(Math.abs(d.delta))
          : Math.abs(d.delta).toLocaleString();
        return `${sign}${abs} (${d.direction === "up" ? "+" : d.direction === "down" ? "-" : ""}${Math.abs(d.pct)}%)`;
      };

      // 1. Delta Summary
      addSheet(
        "Delta Summary",
        `Comparison: ${fromA}–${toA}  vs  ${fromB}–${toB}`,
        [
          "Metric",
          `Period A (${fromA}–${toA})`,
          `Period B (${fromB}–${toB})`,
          "Change",
          "Change %",
        ],
        [
          [
            "New Leads",
            data.kpi.newLeads,
            cmp.kpi.newLeads,
            this.getDelta(data.kpi.newLeads, cmp.kpi.newLeads).delta,
            this.getDelta(data.kpi.newLeads, cmp.kpi.newLeads).pct,
          ],
          [
            "Converted Leads",
            data.kpi.convertedLeads,
            cmp.kpi.convertedLeads,
            this.getDelta(data.kpi.convertedLeads, cmp.kpi.convertedLeads)
              .delta,
            this.getDelta(data.kpi.convertedLeads, cmp.kpi.convertedLeads).pct,
          ],
          [
            "Conversion Rate",
            data.kpi.conversionRate,
            cmp.kpi.conversionRate,
            this.getDelta(data.kpi.conversionRate, cmp.kpi.conversionRate)
              .delta,
            this.getDelta(data.kpi.conversionRate, cmp.kpi.conversionRate).pct,
          ],
          [
            "Proposals Sent",
            data.kpi.proposalsSent,
            cmp.kpi.proposalsSent,
            this.getDelta(data.kpi.proposalsSent, cmp.kpi.proposalsSent).delta,
            this.getDelta(data.kpi.proposalsSent, cmp.kpi.proposalsSent).pct,
          ],
          [
            "Total Revenue",
            Number(data.kpi.totalRevenue),
            Number(cmp.kpi.totalRevenue),
            this.getDelta(data.kpi.totalRevenue, cmp.kpi.totalRevenue).delta,
            this.getDelta(data.kpi.totalRevenue, cmp.kpi.totalRevenue).pct,
          ],
        ],
        [28, 22, 22, 14, 12],
      );

      // 2. Leads by Source (A vs B side-by-side)
      const allSources = Array.from(
        new Set([
          ...data.leadsBySource.map((s) => s.source),
          ...cmp.leadsBySource.map((s) => s.source),
        ]),
      );
      addSheet(
        "Leads by Source",
        `Leads by Source — ${fromA}–${toA} vs ${fromB}–${toB}`,
        ["Source", `Period A`, `Period B`, "Δ Count", "Δ %"],
        allSources.map((src) => {
          const a =
            data.leadsBySource.find((s) => s.source === src)?.count ?? 0;
          const b = cmp.leadsBySource.find((s) => s.source === src)?.count ?? 0;
          const d = this.getDelta(a, b);
          return [src, a, b, d.delta, d.pct];
        }),
        [22, 12, 12, 10, 10],
      );

      // 3. Revenue by Category (A vs B side-by-side)
      const allCats = Array.from(
        new Set([
          ...data.revenueByCategory.map((c) => c.category),
          ...cmp.revenueByCategory.map((c) => c.category),
        ]),
      );
      addSheet(
        "Revenue by Category",
        `Revenue by Category — ${fromA}–${toA} vs ${fromB}–${toB}`,
        [
          "Category",
          "Period A Revenue",
          "Period B Revenue",
          "Δ Revenue",
          "Δ %",
        ],
        allCats.map((cat) => {
          const a = Number(
            data.revenueByCategory.find((c) => c.category === cat)?.revenue ??
              0,
          );
          const b = Number(
            cmp.revenueByCategory.find((c) => c.category === cat)?.revenue ?? 0,
          );
          const d = this.getDelta(a, b);
          return [cat, a, b, d.delta, d.pct];
        }),
        [22, 18, 18, 14, 10],
      );

      // 4. Proposal Status (A vs B side-by-side)
      const statuses = ["Approved", "Pending", "Rejected"] as const;
      addSheet(
        "Proposal Status",
        `Proposal Status — ${fromA}–${toA} vs ${fromB}–${toB}`,
        ["Status", "Period A", "Period B", "Δ Count", "Δ %"],
        statuses.map((s) => {
          const a = this.getStatusCount(s);
          const b = this.getCompareStatusCount(s);
          const d = this.getDelta(a, b);
          return [s, a, b, d.delta, d.pct];
        }),
        [16, 12, 12, 10, 10],
      );

      // 5 & 6. Top Leads — separate sheets (names differ across periods)
      addSheet(
        `Top Leads (A)`,
        `Top Leads by Revenue — ${fromA}–${toA}`,
        ["#", "Lead", "Source", "Proposals", "Revenue"],
        data.revenueByLead.map((l, i) => [
          i + 1,
          l.leadName,
          l.source ?? "—",
          l.proposalCount,
          Number(l.revenue),
        ]),
        [5, 35, 18, 12, 16],
      );
      addSheet(
        `Top Leads (B)`,
        `Top Leads by Revenue — ${fromB}–${toB}`,
        ["#", "Lead", "Source", "Proposals", "Revenue"],
        cmp.revenueByLead.map((l, i) => [
          i + 1,
          l.leadName,
          l.source ?? "—",
          l.proposalCount,
          Number(l.revenue),
        ]),
        [5, 35, 18, 12, 16],
      );

      const fileName = `lead-analytics-comparison_${fromA}_vs_${fromB}_${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(workbook, fileName);
      return;
    }

    // ── SINGLE PERIOD (original logic, unchanged) ─────────────────────────────
    addSheet(
      "Summary",
      `Lead Analytics — ${fromA} - ${toA}`,
      ["Metric", "Value"],
      [
        ["New Leads", data.kpi.newLeads],
        ["Converted Leads", data.kpi.convertedLeads],
        ["Conversion Rate (%)", data.kpi.conversionRate],
        ["Proposals Sent", data.kpi.proposalsSent],
        ["Total Revenue", Number(data.kpi.totalRevenue)],
        ["Total Leads (all time)", data.kpi.totalLeads],
      ],
      [35, 20],
    );

    addSheet(
      "Leads by Source",
      `Leads by Source — ${fromA} - ${toA}`,
      ["Source", "Count"],
      data.leadsBySource.map((s) => [s.source, s.count]),
      [25, 12],
    );

    addSheet(
      "Revenue by Category",
      `Revenue by Category — ${fromA} - ${toA}`,
      ["Category", "Proposals", "Revenue"],
      data.revenueByCategory.map((c) => [
        c.category,
        c.proposalCount,
        Number(c.revenue),
      ]),
      [25, 12, 18],
    );

    addSheet(
      "Top Leads",
      `Top Leads by Revenue — ${fromA} - ${toA}`,
      ["#", "Lead Name", "Source", "Proposals", "Revenue"],
      data.revenueByLead.map((l, i) => [
        i + 1,
        l.leadName,
        l.source ?? "—",
        l.proposalCount,
        Number(l.revenue),
      ]),
      [5, 35, 20, 12, 18],
    );

    addSheet(
      "Monthly Trend",
      "Monthly Trend (last 12 months)",
      ["Month", "New Leads", "Converted", "Proposals", "Revenue"],
      data.monthlyTrend.map((m) => [
        m.month,
        m.newLeads,
        m.converted,
        m.proposals,
        Number(m.revenue),
      ]),
      [12, 12, 12, 12, 18],
    );

    addSheet(
      "Proposal Status",
      `Proposal Status Breakdown — ${fromA} - ${toA}`,
      ["Status", "Count"],
      data.proposalStatusBreakdown.map((s) => [s.status, s.count]),
      [18, 12],
    );

    XLSX.writeFile(
      workbook,
      `lead-analytics-${fromA} - ${toA}-${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
  }

  // ── Navigation helpers ────────────────────────────────────────────────────
  navigateToLeads(filters?: {
    status?: number;
    source?: string;
    fromDate?: string;
    toDate?: string;
  }) {
    const period = this.leadAnalytics?.period;
    const preFilter = {
      ...filters,
      fromDate: period?.fromDate?.slice(0, 10),
      toDate: period?.toDate?.slice(0, 10),
      employees: this.selectedEmployees,
    };
    this.router
      .navigate(["/marketing/leads"], { state: { preFilter: preFilter ?? {} } })
      .then(() => window.location.reload());
  }

  navigateToLeadsBySource(source: string) {
    this.navigateToLeads({ source });
  }

  navigateToProposalByCategory(type: string) {
    this.navigateToProposals({ type, clientStatus: 1 });
  }

  navigateToProposalByStatus(clientStatus: number) {
    this.navigateToProposals({ clientStatus });
  }

  navigateToSendProposal() {
    this.navigateToProposals({ showSentProposalOnly: true });
  }

  navigateToProposals(filters?: {
    clientStatus?: number;
    type?: string;
    fromDate?: string;
    toDate?: string;
    showSentProposalOnly?: boolean;
  }) {
    const period = this.leadAnalytics?.period;
    this.router
      .navigate(["/list-proposals"], {
        state: {
          ...filters,
          fromDate: period?.fromDate?.slice(0, 10),
          toDate: period?.toDate?.slice(0, 10),
          employees: this.selectedEmployees,
          showLeadOnly: true,
          showSentProposalOnly: filters?.showSentProposalOnly,
        },
      })
      .then(() => window.location.reload());
  }

  getRouter(): Router {
    return this.router;
  }

  onProposalStatusChartClick(event: any): void {
    const index = event?.active?.[0]?.index;
    const statusMap: Record<number, number> = { 0: 1, 1: 0, 2: 2 };
    if (index !== undefined && statusMap[index] !== undefined) {
      this.navigateToProposalByStatus(statusMap[index]);
    }
  }

  selectAgingBucket(key: AgingBucketKey): void {
    this.selectedAgingBucket = this.selectedAgingBucket === key ? null : key;
  }

  getAgingCount(key: AgingBucketKey): number {
    return this.leadAnalytics?.agingProposals?.summary[key] ?? 0;
  }

  getSelectedBucketDef() {
    return (
      AGING_BUCKET_DEFS.find((b) => b.key === this.selectedAgingBucket) ?? null
    );
  }

  getDaysBadgeClass(days: number): string {
    if (days <= 3) return "days-fresh";
    if (days <= 7) return "days-followup";
    if (days <= 14) return "days-overdue";
    if (days <= 30) return "days-critical";
    return "days-stale";
  }

  navigateToAgingProposal(proposal: {
    proposalId: number;
    companyId?: string;
    leadId?: string;
  }): void {
    const entityId = proposal.companyId ? proposal.companyId : proposal.leadId;
    this.router.navigate(
      [`companies/${entityId}/proposals/${proposal.proposalId}`],
      {
        state: { isFromLeads: false, proposal, isFromAllProposals: true },
      },
    );
  }

  private getMonthsInPeriod(p: PeriodFilter): number {
    if (p.mode === "month") return 1;
    if (p.mode === "year") return 12;
    if (!p.from || !p.to) return 1;
    const from = new Date(p.from);
    const to = new Date(p.to);
    const months =
      (to.getFullYear() - from.getFullYear()) * 12 +
      (to.getMonth() - from.getMonth()) +
      1;
    return Math.max(months, 1);
  }

  /** How many employees the current target should be multiplied by */
  private get targetEmployeeCount(): number {
    if (this.selectedEmployees.length > 0) return this.selectedEmployees.length;
    if (!this.isSuperAdmin() && this.employeeId) return 1;
    // superadmin, no filter applied → whole team
    return this.employees.length || 1;
  }

  getRevenueTarget(p: PeriodFilter): number {
    return (
      this.EMPLOYEE_MONTHLY_TARGET *
      this.getMonthsInPeriod(p) *
      this.targetEmployeeCount
    );
  }

  get revenueTargetA(): number {
    return this.getRevenueTarget(this.periodA);
  }
  get revenueTargetB(): number {
    return this.getRevenueTarget(this.periodB);
  }

  getTargetProgress(actual: number | string, target: number): number {
    if (target <= 0) return 0;
    return Math.min(Math.round((Number(actual ?? 0) / target) * 100), 999);
  }

  formatTargetRevenue(value: number | string | undefined): string {
    const n = Number(value ?? 0);
    if (n >= 1_000_000) return `${Math.round(n / 1_000_000)}M`;
    if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
    return `${Math.round(n).toLocaleString()}`;
  }
}
