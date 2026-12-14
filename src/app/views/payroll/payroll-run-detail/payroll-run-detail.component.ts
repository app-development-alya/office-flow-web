import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatTableModule } from "@angular/material/table";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatDialog } from "@angular/material/dialog";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { PayrollItem, PayrollRun } from "../../../model/payroll";
import { PayrollItemEditModalComponent } from "../payroll-item-edit-modal/payroll-item-edit-modal.component";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatCardModule } from "@angular/material/card";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { MoneyPipe } from "../../../common/money.pipe";
import { PayrollService } from "../../../common/services/payroll-service";

import * as XLSX from "xlsx";

@Component({
  selector: "app-payroll-run-detail",
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatProgressBarModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    NgbAlertModule,
    MatExpansionModule,
    MatCardModule,
    MoneyPipe,
  ],
  templateUrl: "./payroll-run-detail.component.html",
  styleUrl: "./payroll-run-detail.component.scss",
})
export class PayrollRunDetailComponent {
  displayedColumns: string[] = [
    "employee",
    "payableDays",
    "gross",
    "bonus",
    "deductions",
    "netPay",
    "actions",
  ];

  run: PayrollRun | null = null;
  dataSource: PayrollItem[] = [];
  isLoading = false;
  alertMessage: string | null = null;
  runId!: number;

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

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private payrollService: PayrollService,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef,
  ) {
    // ADJUST param name to match your route config (:id vs :runId etc.)
    this.runId = Number(this.route.snapshot.paramMap.get("id"));
    this.loadRun();
  }

  loadRun() {
    this.isLoading = true;
    this.payrollService.getPayrollRunDetails(this.runId).subscribe({
      next: (res) => {
        this.isLoading = false;
        this.run = res.run;
        this.dataSource = res.items || [];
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

  monthLabel(month: number): string {
    return this.monthNames[month - 1] || String(month);
  }

  openEditModal(item: PayrollItem) {
    if (this.run?.status === "paid") return;
    const dialogRef = this.dialog.open(PayrollItemEditModalComponent, {
      maxWidth: "90vh",
      maxHeight: "90vh",
      data: item,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) this.loadRun();
    });
  }

  // openConfirmDialog now returns the afterClosed observable so callers can
  // subscribe and act on the result themselves, instead of swallowing it.
  openConfirmDialog(title: string, message: string) {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: title,
        message: message,
      },
    });
    return ref.afterClosed();
  }

  recompute() {
    if (!this.run || this.run.status === "paid") return;

    this.openConfirmDialog(
      "Recompute Payroll",
      `Recompute ${this.monthLabel(this.run.month)} ${this.run.year} (${this.run.currency}) payroll from current salary and leave data? Any bonuses or deductions you've already entered will be kept.`,
    ).subscribe((ok) => {
      if (!ok || !this.run) return;

      this.isLoading = true;
      this.payrollService.recomputePayrollRun(this.run.id).subscribe({
        next: (res) => {
          this.loadRun();
          if (res.noLongerMatching?.length) {
            this.alertMessage = `${res.noLongerMatching.length} employee(s) on this run no longer match this month's data (e.g. resigned) — review manually.`;
          }
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.error?.message || "Failed to recompute payroll run";
          this.cdr.detectChanges();
        },
      });
    });
  }

  markAsPaid() {
    if (!this.run || this.run.status === "paid") return;

    this.openConfirmDialog(
      "Mark as Paid",
      `Mark ${this.monthLabel(this.run.month)} ${this.run.year} (${this.run.currency}) payroll as paid?`,
    ).subscribe((ok) => {
      if (!ok || !this.run) return;

      this.isLoading = true;
      this.payrollService.markPayrollRunAsPaid(this.run.id).subscribe({
        next: () => this.loadRun(),
        error: (error) => {
          this.isLoading = false;
          this.alertMessage = error.error?.message || "Failed to mark as paid";
          this.cdr.detectChanges();
        },
      });
    });
  }

  goBack() {
    // ADJUST route path to match your routing module
    this.router.navigate(["/hr/payroll/runs"]);
  }

  closeAlert() {
    this.alertMessage = null;
  }

  get totalGross() {
    return this.dataSource.reduce((s, i) => s + (Number(i.grossPay) || 0), 0);
  }

  get totalNet() {
    return this.dataSource.reduce((s, i) => s + (Number(i.netPay) || 0), 0);
  }

  exportToExcel() {
    if (!this.run || !this.dataSource.length) return;

    const currency = this.run.currency;
    const round2 = (n: any) => Math.round((Number(n) || 0) * 100) / 100;

    const title = `Payroll – ${this.monthLabel(this.run.month)} ${this.run.year} – ${currency} (${
      this.run.status === "paid" ? "Paid" : "Processed"
    })`;

    const headers = [
      "Employee",
      `Basic Salary (${currency})`,
      `Housing Allowance (${currency})`,
      `Transport Allowance (${currency})`,
      `Other Allowance (${currency})`,
      "Payable Days",
      "Total Days",
      "LOP Days",
      `Gross Pay (${currency})`,
      `Bonus (${currency})`,
      `Other Additions (${currency})`,
      `Other Deductions (${currency})`,
      `Net Pay (${currency})`,
      "Notes",
    ];

    // Amounts are exported as real numbers (not formatted strings)
    // so they can be summed and sorted in Excel.
    const rows: (string | number)[][] = this.dataSource.map((i) => [
      `${i.firstName ?? ""} ${i.lastName ?? ""}`.trim(),
      round2(i.basicSalary),
      round2(i.housingAllowance),
      round2(i.transportAllowance),
      round2(i.otherAllowance),
      Number(i.payableDays) || 0,
      Number(i.totalDaysInMonth) || 0,
      Number(i.lopDays) || 0,
      round2(i.grossPay),
      round2(i.bonus),
      round2(i.otherAdditions),
      round2(i.otherDeductions),
      round2(i.netPay),
      i.notes ?? "",
    ]);

    const sum = (col: number) =>
      round2(rows.reduce((s, r) => s + (Number(r[col]) || 0), 0));

    const totalRow: (string | number)[] = [
      `Total (${rows.length} employees)`,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      sum(8),
      sum(9),
      sum(10),
      sum(11),
      sum(12),
      "",
    ];

    const aoa = [[title], headers, ...rows, totalRow];
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(aoa);

    // Title row spans all columns
    worksheet["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } },
    ];

    worksheet["!cols"] = [
      { wch: 30 },
      { wch: 20 },
      { wch: 24 },
      { wch: 24 },
      { wch: 20 },
      { wch: 14 },
      { wch: 12 },
      { wch: 10 },
      { wch: 20 },
      { wch: 18 },
      { wch: 22 },
      { wch: 22 },
      { wch: 20 },
      { wch: 40 },
    ];

    // Two decimals + thousands separator on every amount column
    const amountCols = [1, 2, 3, 4, 8, 9, 10, 11, 12];
    for (let r = 2; r < aoa.length; r++) {
      for (const c of amountCols) {
        const cell = worksheet[XLSX.utils.encode_cell({ r, c })];
        if (cell && cell.t === "n") cell.z = "#,##0.00";
      }
    }

    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Payroll");

    XLSX.writeFile(
      workbook,
      `payroll-${this.monthLabel(this.run.month)}-${this.run.year}-${currency}.xlsx`,
    );
  }
}
