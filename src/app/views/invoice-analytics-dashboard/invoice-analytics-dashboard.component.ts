import {
  NgIf,
  NgFor,
  CommonModule,
  DecimalPipe,
  AsyncPipe,
} from "@angular/common";
import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  inject,
} from "@angular/core";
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

import { DashboardService } from "../home/dashboard.service";
import { Employee } from "../../model/employe";
import { EmployeeService } from "../employees/employee.service";
import { AuthService } from "../auth/auth.service";
import { toUser } from "../../model/user";
import { EventBusService } from "../../common/event-bus-service";
import * as XLSX from "xlsx";
import { formatDate, formatDateToDMY } from "../../common/date.format";
import { Router } from "@angular/router";
import { InvoiceAnalyticsResponse } from "../../model/invoice-analytics-response";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";
import { MatDialog } from "@angular/material/dialog";
import { CompanyManager } from "../companies/company.manager";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { AiChatComponent } from "../ai-chat/ai-chat.component";
import { AiFeaturesService } from "../../common/services/ai-features.service";

// TODO: adjust to your actual service-type naming — reused the same keys
// as TYPE_COLORS in the leads dashboard as a starting point since services
// map to the same accounting/audit/tax/etc. categories there.
const SERVICE_COLORS: Record<string, string> = {
  accounting: "#3b82f6",
  audit: "#10b981",
  tax: "#f59e0b",
  advisory: "#8b5cf6",
  proforma: "#ec4899",
  liquidation: "#6b7280",
};

export const AGING_INVOICE_BUCKET_DEFS = [
  { key: "fresh", label: "Fresh", range: "0–3 days", cls: "bucket-fresh" },
  {
    key: "followUp",
    label: "Follow Up",
    range: "4-7 days",
    cls: "bucket-followup",
  },
  {
    key: "overdue",
    label: "Overdue",
    range: "8-14 days",
    cls: "bucket-overdue",
  },
  {
    key: "critical",
    label: "Critical",
    range: "15-30 days",
    cls: "bucket-critical",
  },
  { key: "stale", label: "Stale", range: "31+ days", cls: "bucket-stale" },
] as const;

export type AgingInvoiceBucketKey =
  (typeof AGING_INVOICE_BUCKET_DEFS)[number]["key"];

/** One period's filter state — reused for both Period A and Period B */
interface PeriodFilter {
  mode: "month" | "year" | "range";
  month: any;
  year: string;
  from: string;
  to: string;
}

@Component({
  selector: "app-invoice-analytics-dashboard",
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
    MatDatepickerModule,
    AiChatComponent,
  ],
  templateUrl: "./invoice-analytics-dashboard.component.html",
  styleUrl: "./invoice-analytics-dashboard.component.scss",
})
export class InvoiceAnalyticsDashboardComponent implements OnInit {
  @ViewChild("aiChat") aiChat!: AiChatComponent;
  // ── Loading ───────────────────────────────────────────────────────────────
  isLoading = false;
  isInvoiceAnalyticsLoading = false;
  isLoadingEmployees = false;
  alertMessage: string | null = null;

  // ── Analytics data ────────────────────────────────────────────────────────
  invoiceAnalytics: InvoiceAnalyticsResponse | null = null;

  // ── Compare mode ─────────────────────────────────────────────────────────
  compareMode = false;
  compareAnalytics: InvoiceAnalyticsResponse | null = null;

  /** Period A filter (current / primary) */
  periodA: PeriodFilter = {
    mode: "month",
    month: this.currentMonthObj(),
    year: String(new Date().getFullYear()),
    from: "",
    to: "",
  };

  /** Period B filter (comparison) — defaults to previous month */
  periodB: PeriodFilter = {
    mode: "month",
    month: null,
    year: String(new Date().getFullYear()),
    from: "",
    to: "",
  };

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
  @ViewChild("employeeInput") employeeInput!: ElementRef<HTMLInputElement>;

  agingBucketDefs = AGING_INVOICE_BUCKET_DEFS;
  selectedAgingBucket: AgingInvoiceBucketKey | null = null;

  get maxCompanyOutstanding(): number {
    const vals = this.invoiceAnalytics?.companyOutstanding?.map((c) =>
      Number(c.totalOutstanding),
    ) ?? [0];
    return Math.max(...vals, 1);
  }

  selectedOutstandingCompanyId: string | null = null;

  get selectedCompanyOutstanding() {
    return (
      this.invoiceAnalytics?.companyOutstanding?.find(
        (c) => c.companyId === this.selectedOutstandingCompanyId,
      ) ?? null
    );
  }

  selectOutstandingCompany(companyId: string): void {
    this.selectedOutstandingCompanyId =
      this.selectedOutstandingCompanyId === companyId ? null : companyId;
  }

  get selectedAgingInvoices() {
    if (!this.selectedAgingBucket || !this.invoiceAnalytics?.agingInvoices)
      return [];
    return (
      this.invoiceAnalytics.agingInvoices.buckets[this.selectedAgingBucket]
        ?.invoices ?? []
    );
  }

  // ── Derived maxima ────────────────────────────────────────────────────────
  get maxServiceRevenue(): number {
    const a = this.invoiceAnalytics?.invoicesByService?.map((s) =>
      Number(s.revenue),
    ) ?? [0];
    const b = this.compareAnalytics?.invoicesByService?.map((s) =>
      Number(s.revenue),
    ) ?? [0];
    return Math.max(...a, ...b, 1);
  }

  get maxCompanyRevenue(): number {
    const a = this.invoiceAnalytics?.revenueByCompany?.map((c) =>
      Number(c.revenue),
    ) ?? [0];
    const b = this.compareAnalytics?.revenueByCompany?.map((c) =>
      Number(c.revenue),
    ) ?? [0];
    return Math.max(...a, ...b, 1);
  }

  get paymentStatusTotal(): number {
    return (
      this.invoiceAnalytics?.paymentStatusBreakdown?.reduce(
        (acc, s) => acc + s.count,
        0,
      ) ?? 0
    );
  }

  get comparePaymentStatusTotal(): number {
    return (
      this.compareAnalytics?.paymentStatusBreakdown?.reduce(
        (acc, s) => acc + s.count,
        0,
      ) ?? 0
    );
  }

  // ── Doughnut charts ───────────────────────────────────────────────────────
  paymentStatusChartData: ChartData<"doughnut"> = { labels: [], datasets: [] };
  comparePaymentStatusChartData: ChartData<"doughnut"> = {
    labels: [],
    datasets: [],
  };
  paymentStatusChartOptions: ChartOptions<"doughnut"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
  };

  role: string | null = null;
  employeeId: string | null = "-1";
  notifyingCompanyId: string | null = null;
  dialog = inject(MatDialog);
  /** Which AI features to show: none until a super admin sets up AI */
  readonly aiFeatures = inject(AiFeaturesService);
  companySoaFiles: { [companyId: string]: File[] } = {};

  // ── Constructor ────────────────────────────────────────────────────────────
  constructor(
    private dashboardService: DashboardService,
    private employeeService: EmployeeService,
    private authService: AuthService,
    private eventBus: EventBusService,
    private router: Router,
    private companyManager: CompanyManager,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
  }

  ngOnInit(): void {
    this.periodA.month = this.currentMonthObj();
    this.periodB.month = this.prevMonthObj();
    this.periodB.year = this.periodA.year;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";

    if (this.isSuperAdmin()) this.loadEmployees();
    this.fetchInvoiceAnalytics();
    if (this.authService.getUser() != undefined) this.getUserDetail();
  }

  // ── Compare toggle ────────────────────────────────────────────────────────
  toggleCompareMode(): void {
    this.compareMode = !this.compareMode;
    if (this.compareMode) {
      this.periodB.mode = this.periodA.mode;
      this.fetchInvoiceAnalytics();
    } else {
      this.compareAnalytics = null;
    }
  }

  // ── Employee methods ──────────────────────────────────────────────────────
  loadEmployees(): void {
    this.isLoadingEmployees = true;
    this.employeeService.getAllEmployeesForAdminWithoutRestriction().subscribe({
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
    this.fetchInvoiceAnalytics();
  }

  removeEmployee(employee: Employee): void {
    this.selectedEmployees = this.selectedEmployees.filter(
      (e) => e.id !== employee.id,
    );
    this.employeeInputControl.setValue(this.employeeInputControl.value);
    this.fetchInvoiceAnalytics();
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

  onFilterModeChange(): void {
    if (this.compareMode) this.periodB.mode = this.periodA.mode;
    if (this.periodA.mode !== "range") this.fetchInvoiceAnalytics();
  }

  onBFilterModeChange(): void {
    if (this.periodB.mode !== "range") this.fetchInvoiceAnalytics();
  }

  private buildParamsForPeriod(
    p: PeriodFilter,
  ): Record<string, string | string[]> {
    const params: Record<string, string | string[]> = {};

    if (p.mode === "month") {
      params["month"] = `${p.year}-${p.month?.value}`; // kept for logging/back-compat
      const { from, to } = this.monthRangeIso(p.year, p.month?.value);
      params["fromDate"] = from;
      params["toDate"] = to;
    } else if (p.mode === "year") {
      params["year"] = p.year; // kept for logging/back-compat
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

  /** month value is "01".."12" — build local-midnight → local-end-of-month as UTC instants */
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
  fetchInvoiceAnalytics(): void {
    this.isInvoiceAnalyticsLoading = true;

    if (this.compareMode) {
      forkJoin({
        periodA: this.dashboardService.getInvoiceAnalytics(
          this.buildParamsForPeriod(this.periodA),
        ),
        periodB: this.dashboardService.getInvoiceAnalytics(
          this.buildParamsForPeriod(this.periodB),
        ),
      }).subscribe({
        next: ({ periodA, periodB }) => {
          this.invoiceAnalytics = periodA;
          this.compareAnalytics = periodB;
          this.buildPaymentStatusChart();
          this.isInvoiceAnalyticsLoading = false;
        },
        error: (error) => {
          this.isInvoiceAnalyticsLoading = false;
          this.alertMessage =
            error.message ?? "Failed to load invoice analytics.";
        },
      });
    } else {
      this.dashboardService.getInvoiceAnalytics(this.buildParams()).subscribe({
        next: (data) => {
          this.invoiceAnalytics = data;
          this.buildPaymentStatusChart();
          this.isInvoiceAnalyticsLoading = false;
        },
        error: (error) => {
          this.isInvoiceAnalyticsLoading = false;
          this.alertMessage =
            error.message ?? "Failed to load invoice analytics.";
        },
      });
    }
  }

  private buildPaymentStatusChart(): void {
    const build = (breakdown: any[]): ChartData<"doughnut"> => {
      const paid = breakdown.find((s) => s.status === "Paid")?.count ?? 0;
      const unpaid = breakdown.find((s) => s.status === "Unpaid")?.count ?? 0;
      const partial = breakdown.find((s) => s.status === "Partial")?.count ?? 0;
      return {
        labels: ["Paid", "Unpaid", "Partial"],
        datasets: [
          {
            data: [paid, unpaid, partial],
            backgroundColor: ["#10b981", "#ef4444", "#f59e0b"],
            borderWidth: 0,
          },
        ],
      };
    };

    this.paymentStatusChartData = build(
      this.invoiceAnalytics?.paymentStatusBreakdown ?? [],
    );
    this.comparePaymentStatusChartData = build(
      this.compareAnalytics?.paymentStatusBreakdown ?? [],
    );
  }

  // ── Comparison helpers ────────────────────────────────────────────────────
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

  getCompareServiceRevenue(category: string): number {
    return Number(
      this.compareAnalytics?.invoicesByService?.find(
        (s) => s.category.toLowerCase() === category.toLowerCase(),
      )?.revenue ?? 0,
    );
  }

  getCompareStatusCount(status: "Paid" | "Unpaid" | "Partial"): number {
    return (
      this.compareAnalytics?.paymentStatusBreakdown?.find(
        (s) => s.status === status,
      )?.count ?? 0
    );
  }

  get periodBLabel(): string {
    if (this.periodB.mode === "month") {
      return `${this.periodB.month?.name ?? ""} ${this.periodB.year}`;
    }
    if (this.periodB.mode === "year") return this.periodB.year;
    const from = this.periodB.from ? formatDateToDMY(this.periodB.from) : "—";
    const to = this.periodB.to ? formatDateToDMY(this.periodB.to) : "—";
    return `${from} – ${to}`;
  }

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

  getServiceColor(category: string): string {
    return SERVICE_COLORS[(category ?? "").toLowerCase()] ?? "#6b7280";
  }

  getStatusCount(status: "Paid" | "Unpaid" | "Partial"): number {
    return (
      this.invoiceAnalytics?.paymentStatusBreakdown?.find(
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
      this.role?.toLowerCase() == "proadmin" ||
      this.role?.toLowerCase() == "accountingadmin" ||
      this.role?.toLowerCase() == "hr&marketingadmin"
    );
  }

  onRangeDateChange(): void {
    if (this.periodA.from) {
      this.periodA.from = formatDate(this.periodA.from);
    }
    if (this.periodA.to) {
      this.periodA.to = formatDate(this.periodA.to);
    }

    if (this.periodA.from && this.periodA.to) {
      this.fetchInvoiceAnalytics();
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
      this.fetchInvoiceAnalytics();
    }
  }

  exportInvoiceAnalyticsToExcel(): void {
    const data = this.invoiceAnalytics;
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

    // ── COMPARE MODE ──────────────────────────────────────────────────────
    if (this.compareMode && this.compareAnalytics) {
      const cmp = this.compareAnalytics;
      const fromB = formatDateToDMY(cmp.period.fromDate);
      const toB = formatDateToDMY(cmp.period.toDate);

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
            "New Invoices",
            data.kpi.newInvoices,
            cmp.kpi.newInvoices,
            this.getDelta(data.kpi.newInvoices, cmp.kpi.newInvoices).delta,
            this.getDelta(data.kpi.newInvoices, cmp.kpi.newInvoices).pct,
          ],
          [
            "Invoiced Amount",
            data.kpi.totalInvoicedAmount,
            cmp.kpi.totalInvoicedAmount,
            this.getDelta(
              data.kpi.totalInvoicedAmount,
              cmp.kpi.totalInvoicedAmount,
            ).delta,
            this.getDelta(
              data.kpi.totalInvoicedAmount,
              cmp.kpi.totalInvoicedAmount,
            ).pct,
          ],
          [
            "Paid Amount",
            data.kpi.totalPaidAmount,
            cmp.kpi.totalPaidAmount,
            this.getDelta(data.kpi.totalPaidAmount, cmp.kpi.totalPaidAmount)
              .delta,
            this.getDelta(data.kpi.totalPaidAmount, cmp.kpi.totalPaidAmount)
              .pct,
          ],
          [
            "Outstanding Amount",
            data.kpi.outstandingAmount,
            cmp.kpi.outstandingAmount,
            this.getDelta(data.kpi.outstandingAmount, cmp.kpi.outstandingAmount)
              .delta,
            this.getDelta(data.kpi.outstandingAmount, cmp.kpi.outstandingAmount)
              .pct,
          ],
          [
            "Collection Rate",
            data.kpi.collectionRate,
            cmp.kpi.collectionRate,
            this.getDelta(data.kpi.collectionRate, cmp.kpi.collectionRate)
              .delta,
            this.getDelta(data.kpi.collectionRate, cmp.kpi.collectionRate).pct,
          ],
        ],
        [26, 22, 22, 14, 12],
      );

      const allCats = Array.from(
        new Set([
          ...data.invoicesByService.map((s) => s.category),
          ...cmp.invoicesByService.map((s) => s.category),
        ]),
      );
      addSheet(
        "Revenue by Service",
        `Revenue by Service — ${fromA}–${toA} vs ${fromB}–${toB}`,
        ["Service", "Period A", "Period B", "Δ Revenue", "Δ %"],
        allCats.map((cat) => {
          const a = Number(
            data.invoicesByService.find((s) => s.category === cat)?.revenue ??
              0,
          );
          const b = Number(
            cmp.invoicesByService.find((s) => s.category === cat)?.revenue ?? 0,
          );
          const d = this.getDelta(a, b);
          return [cat, a, b, d.delta, d.pct];
        }),
        [22, 18, 18, 14, 10],
      );

      const statuses = ["Paid", "Unpaid", "Partial"] as const;
      addSheet(
        "Payment Status",
        `Payment Status — ${fromA}–${toA} vs ${fromB}–${toB}`,
        ["Status", "Period A", "Period B", "Δ Count", "Δ %"],
        statuses.map((s) => {
          const a = this.getStatusCount(s);
          const b = this.getCompareStatusCount(s);
          const d = this.getDelta(a, b);
          return [s, a, b, d.delta, d.pct];
        }),
        [16, 12, 12, 10, 10],
      );

      addSheet(
        `Top Clients (A)`,
        `Top Clients by Revenue — ${fromA}–${toA}`,
        ["#", "Company", "Invoices", "Revenue"],
        data.revenueByCompany.map((c, i) => [
          i + 1,
          c.companyName,
          c.invoiceCount,
          Number(c.revenue),
        ]),
        [5, 35, 12, 16],
      );
      addSheet(
        `Top Clients (B)`,
        `Top Clients by Revenue — ${fromB}–${toB}`,
        ["#", "Company", "Invoices", "Revenue"],
        cmp.revenueByCompany.map((c, i) => [
          i + 1,
          c.companyName,
          c.invoiceCount,
          Number(c.revenue),
        ]),
        [5, 35, 12, 16],
      );

      const fileName = `invoice-analytics-comparison_${fromA}_vs_${fromB}_${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(workbook, fileName);
      return;
    }

    // ── SINGLE PERIOD ────────────────────────────────────────────────────
    addSheet(
      "Summary",
      `Invoice Analytics — ${fromA} - ${toA}`,
      ["Metric", "Value"],
      [
        ["New Invoices", data.kpi.newInvoices],
        ["Invoiced Amount", data.kpi.totalInvoicedAmount],
        ["Paid Amount", data.kpi.totalPaidAmount],
        ["Credit Note Amount", data.kpi.totalCreditNoteAmount],
        ["Outstanding Amount", data.kpi.outstandingAmount],
        ["Collection Rate (%)", data.kpi.collectionRate],
        ["Total Invoices (all time)", data.kpi.totalInvoices],
      ],
      [30, 20],
    );

    addSheet(
      "Revenue by Service",
      `Revenue by Service — ${fromA} - ${toA}`,
      ["Service", "Invoices", "Revenue"],
      data.invoicesByService.map((s) => [
        s.category,
        s.invoiceCount,
        s.revenue,
      ]),
      [25, 12, 18],
    );

    addSheet(
      "Top Clients",
      `Top Clients by Revenue — ${fromA} - ${toA}`,
      ["#", "Company", "Invoices", "Revenue"],
      data.revenueByCompany.map((c, i) => [
        i + 1,
        c.companyName,
        c.invoiceCount,
        c.revenue,
      ]),
      [5, 35, 12, 18],
    );

    addSheet(
      "Monthly Trend",
      "Monthly Trend (last 12 months)",
      ["Month", "Invoices", "Invoiced", "Collected"],
      data.monthlyTrend.map((m) => [
        m.month,
        m.invoiceCount,
        m.invoiced,
        m.collected,
      ]),
      [12, 12, 16, 16],
    );

    addSheet(
      "Payment Status",
      `Payment Status Breakdown — ${fromA} - ${toA}`,
      ["Status", "Count"],
      data.paymentStatusBreakdown.map((s) => [s.status, s.count]),
      [18, 12],
    );

    XLSX.writeFile(
      workbook,
      `invoice-analytics-${fromA} - ${toA}-${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
  }

  navigateToInvoices(filters?: {
    paid?: number;
    fromDate?: string;
    toDate?: string;
    services?: [string];
  }) {
    const period = this.invoiceAnalytics?.period;
    const preFilter = {
      ...filters,
      fromDate: period?.fromDate?.slice(0, 10),
      toDate: period?.toDate?.slice(0, 10),
      employees: this.selectedEmployees,
    };
    this.router
      .navigate(["/invoices/all"], { state: { preFilter: preFilter ?? {} } })
      .then(() => window.location.reload());
  }

  navigateToInvoicesByStatus(paid: number) {
    this.navigateToInvoices({ paid });
  }

  navigateToInvoicesByServices(service?: string) {
    let services: [string] = [service ?? ""];
    this.navigateToInvoices({ services });
  }

  getRouter(): Router {
    return this.router;
  }

  onPaymentStatusChartClick(event: any): void {
    const index = event?.active?.[0]?.index;
    // chart order is [Paid, Unpaid, Partial] -> paid codes [1, 0, 2]
    const statusMap: Record<number, number> = { 0: 1, 1: 0, 2: 2 };
    if (index !== undefined && statusMap[index] !== undefined) {
      this.navigateToInvoicesByStatus(statusMap[index]);
    }
  }

  selectAgingBucket(key: AgingInvoiceBucketKey): void {
    this.selectedAgingBucket = this.selectedAgingBucket === key ? null : key;
  }

  getAgingCount(key: AgingInvoiceBucketKey): number {
    return this.invoiceAnalytics?.agingInvoices?.summary[key] ?? 0;
  }

  getAgingTotal(key: AgingInvoiceBucketKey): number {
    return (
      this.invoiceAnalytics?.agingInvoices?.buckets[key]?.totalOutstanding ?? 0
    );
  }

  getSelectedBucketDef() {
    return (
      AGING_INVOICE_BUCKET_DEFS.find(
        (b) => b.key === this.selectedAgingBucket,
      ) ?? null
    );
  }

  getDaysBadgeClass(days: number): string {
    if (days <= 3) return "days-fresh";
    if (days <= 7) return "days-followup";
    if (days <= 14) return "days-overdue";
    if (days <= 30) return "days-critical";
    return "days-stale";
  }

  navigateToAgingInvoice(invoice: {
    invoiceId: string;
    companyId?: string;
    companyServiceId?: string;
  }): void {
    const url = `companies/${invoice.companyId}/invoice/${invoice?.companyServiceId}`;
    this.router.navigate([url], {
      state: {
        invoice: invoice,
        isFromDashboard: true,
      },
    });
  }

  exportAgingInvoicesToExcel(): void {
    const bucketDef = this.getSelectedBucketDef();
    const invoices = this.selectedAgingInvoices;
    if (!bucketDef || invoices.length === 0) return;

    const headers = [
      "#",
      "Invoice #",
      "Client",
      "Employee",
      "Invoice Date",
      "Days Outstanding",
      "Total",
      "Paid",
      "Outstanding",
    ];
    const rows = invoices.map((inv: any, i: number) => [
      i + 1,
      inv.invoiceNumber,
      inv.clientName,
      `${inv.employeeFirstName ?? ""} ${inv.employeeLastName ?? ""}`.trim(),
      formatDateToDMY(inv.invoiceDate),
      inv.daysSinceInvoice,
      Number(inv.total),
      Number(inv.paidAmount),
      Number(inv.outstanding),
    ]);

    const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);
    XLSX.utils.sheet_add_aoa(
      ws,
      [[`Invoice Aging — ${bucketDef.label} (${bucketDef.range})`]],
      { origin: "A1" },
    );
    XLSX.utils.sheet_add_aoa(ws, [headers], { origin: "A2" });
    XLSX.utils.sheet_add_aoa(ws, rows, { origin: "A3" });
    ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } }];
    ws["!cols"] = [5, 16, 24, 20, 14, 16, 14, 14, 14].map((wch) => ({ wch }));

    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, ws, "Aging Invoices");

    const fileName = `invoice-aging-${bucketDef.key}-${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  }

  notifyCompanyOutstanding(company: any): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "400px",
      data: {
        title: "Confirm send notification",
        message: `Send a payment reminder to ${company.companyName} for ${company.invoices.length} outstanding invoice(s)?`,
        cancelButtonTitle: "Cancel",
        submitButtonTitle: "Confirm",
        isHtml: true,
      },
    });

    dialogRef.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.notifyingCompanyId = company.companyId;
      this.notifyClient(company);
    });
  }

  notifyClient(company: any) {
    const invoiceIds: string[] = (company.invoices || [])
      .map((inv: any) => inv.invoiceId) // confirm this matches your model's id field
      .filter((id: string | undefined): id is string => !!id);

    if (!invoiceIds.length) return;

    var file: File | null = null;
    const companyFiles = this.companySoaFiles[company.companyId] || [];
    if (companyFiles.length) {
      file = companyFiles[0];
    } else {
      file = null;
    }
    this.isLoading = true;
    this.companyManager
      .sendOutstandingNotificationToClient(invoiceIds, file)
      .subscribe({
        next: () => {
          this.isLoading = false;
          const notifiedAt = new Date().toISOString();
          (company.invoices || []).forEach((inv: any) => {
            if (invoiceIds.includes(inv.invoiceId)) {
              inv.lastNotifiedAt = notifiedAt;
            }
          });
          this.removeCompanySoaFile(company.companyId);
          this.isLoading = false;
          this.alertMessage = "Notification sent successfully";
          this.notifyingCompanyId = null;
        },
        error: (error) => {
          this.notifyingCompanyId = null;
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
        },
      });
  }

  getSoaFileForCompany(companyId: string): File[] | null {
    return this.companySoaFiles[companyId] || null;
  }

  getSoaFileName(companyId: string): string {
    const files = this.companySoaFiles[companyId] || [];
    return files.length > 0 ? files[0].name : "";
  }

  onCompanySoaSelected(event: Event, companyId: string): void {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.companySoaFiles[companyId] = Array.from(input.files);
    }
  }

  removeCompanySoaFile(companyId: string, event?: Event): void {
    if (event) event.stopPropagation();
    delete this.companySoaFiles[companyId];
  }

  getLatestNotifiedAt(company: any): string | null {
    const dates = (company.invoices || [])
      .map((inv: any) => inv.lastNotifiedAt)
      .filter((d: any): d is string => !!d);

    if (!dates.length) return null;

    return dates.reduce((latest: string, current: string) =>
      new Date(current) > new Date(latest) ? current : latest,
    );
  }

  getContextForAI() {
    return {};
  }
}
