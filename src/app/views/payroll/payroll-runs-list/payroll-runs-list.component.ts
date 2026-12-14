import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatDialog } from "@angular/material/dialog";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Router } from "@angular/router";
import { PayrollService } from "../../../common/services/payroll-service";
import { PayrollRun } from "../../../model/payroll";
import { GeneratePayrollRunModalComponent } from "../generate-payroll-run-modal/generate-payroll-run-modal.component";
import { MoneyPipe } from "../../../common/money.pipe";

interface RunGroup {
  key: string;
  month: number;
  year: number;
  runs: PayrollRun[];
}

@Component({
  selector: "app-payroll-runs-list",
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    NgbAlertModule,
    MoneyPipe,
  ],
  templateUrl: "./payroll-runs-list.component.html",
  styleUrl: "./payroll-runs-list.component.scss",
})
export class PayrollRunsListComponent {
  dataSource: PayrollRun[] = [];
  groups: RunGroup[] = [];
  currencyOptions: { code: string; count: number }[] = [];
  currencyFilter = "ALL";

  isLoading = false;
  alertMessage: string | null = null;

  monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  private currencyNames: Record<string, string> = {
    AED: "UAE Dirham",
    INR: "Indian Rupee",
  };

  constructor(
    private payrollService: PayrollService,
    private dialog: MatDialog,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {
    this.loadRuns();
  }

  loadRuns() {
    this.isLoading = true;
    this.payrollService.getPayrollRuns().subscribe({
      next: (res) => {
        this.isLoading = false;
        this.dataSource = res.data || [];
        this.rebuild();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.error?.message || "Something went wrong please try again!!!";
        this.cdr.detectChanges();
      },
    });
  }

  setFilter(code: string) {
    this.currencyFilter = code;
    this.rebuild();
  }

  // Rebuilds filter options and month groups. Called on load and filter change,
  // not from a getter, so the template isn't handed new arrays every cycle.
  private rebuild() {
    const codes = Array.from(
      new Set(this.dataSource.map((r) => r.currency)),
    ).sort();

    this.currencyOptions = codes.map((code) => ({
      code,
      count: this.dataSource.filter((r) => r.currency === code).length,
    }));

    // If the selected currency no longer exists in the data, fall back to All.
    if (this.currencyFilter !== "ALL" && !codes.includes(this.currencyFilter)) {
      this.currencyFilter = "ALL";
    }

    const visible =
      this.currencyFilter === "ALL"
        ? this.dataSource
        : this.dataSource.filter((r) => r.currency === this.currencyFilter);

    // Backend already sorts by year DESC, month DESC, currency ASC,
    // and a Map keeps insertion order, so groups come out newest first.
    const map = new Map<string, RunGroup>();
    for (const run of visible) {
      const key = `${run.year}-${run.month}`;
      if (!map.has(key)) {
        map.set(key, { key, month: run.month, year: run.year, runs: [] });
      }
      map.get(key)!.runs.push(run);
    }
    this.groups = Array.from(map.values());
  }

  openGenerateModal() {
    const dialogRef = this.dialog.open(GeneratePayrollRunModalComponent, {
      maxWidth: "90vh",
      maxHeight: "90vh",
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadRuns();
        if (typeof result === "object" && result.message) {
          this.alertMessage = result.message;
        }
      }
    });
  }

  openRun(run: PayrollRun) {
    // ADJUST route path to match your routing module
    this.router.navigate([`hr/payroll/detail/${run.id}`]);
  }

  monthLabel(month: number): string {
    return this.monthNames[month - 1] || String(month);
  }

  currencyName(code: string): string {
    return this.currencyNames[code] || "";
  }

  closeAlert() {
    this.alertMessage = null;
  }
}
