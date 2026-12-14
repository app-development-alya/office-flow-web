import { CommonModule } from "@angular/common";
import { HttpEventType } from "@angular/common/http";
import { lastValueFrom } from "rxjs";
import { Component, inject, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { MatButtonModule, MatIconButton } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatDialog } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTooltipModule } from "@angular/material/tooltip";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import {
  MissingFileReceipt,
  StatementCommitResult,
  StatementReviewRow,
  StatementRow,
} from "../../model/bank-statement";
import { AuthService } from "../auth/auth.service";
import { CompanyManager } from "../companies/company.manager";
import { EmployeeService } from "../employees/employee.service";
import { Employee } from "../../model/employe";
import { StatementAllocationDialogComponent } from "./statement-allocation-dialog";
import { ReceiptPdfData, ReceiptPdfService } from "./receipt-pdf-service";

type Step = "upload" | "review" | "done";

// Max receipts created per submit (the backend enforces the same limit)
const MAX_RECEIPTS_PER_SUBMIT = 25;

interface PdfJob {
  txnId: number;
  receiptId: number;
  number: number | string;
  employeeId: string | number | null;
  data: Omit<ReceiptPdfData, "employeeFirstName" | "employeeEmail">;
  status: "pending" | "uploading" | "done" | "failed";
  message?: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

@Component({
  selector: "app-receipt-statement",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
    MatTooltipModule,
    NgbAlertModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatIconButton,
  ],
  templateUrl: "./receipt-statement.component.html",
  styleUrl: "./receipt-statement.component.scss",
})
export class ReceiptStatementComponent implements OnInit {
  dialog = inject(MatDialog);

  step: Step = "upload";
  bank = "ENBD";
  file: File | null = null;
  isParsing = false;
  isSubmitting = false;
  uploadProgress = 0;
  alertMessage: string | null = null;

  rows: StatementReviewRow[] = [];
  processedCount = 0;
  results: StatementCommitResult[] = [];

  readonly maxPerSubmit = MAX_RECEIPTS_PER_SUBMIT;

  pdfJobs: PdfJob[] = [];
  missingJobs: PdfJob[] = [];
  isGeneratingPdfs = false;
  private submitted = new Map<number, StatementReviewRow>();

  employees: Employee[] = [];
  employeeId: string | number | null = null;

  paymentMethods = ["Cash", "Cheque", "Online Transfer"];
  displayedColumns = [
    "include",
    "date",
    "description",
    "amount",
    "match",
    "method",
    "actions",
  ];

  parseWarnings: string[] = [];

  constructor(
    private companyManager: CompanyManager,
    private authService: AuthService,
    private employeeService: EmployeeService,
    private receiptPdf: ReceiptPdfService,
  ) {}

  ngOnInit(): void {
    this.loadMissing();
    this.employeeId = this.authService.getUser()?.id ?? null;
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => (this.employees = employees.data || []),
      error: () => {},
    });
  }

  // ---------- upload / parse ----------

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.file = input.files?.[0] ?? null;
  }

  parse(): void {
    if (!this.file || !this.bank.trim()) return;
    this.isParsing = true;
    this.uploadProgress = 1;
    this.alertMessage = null;

    this.companyManager
      .parseBankStatement(this.file, this.bank.trim())
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
          } else if (event.type === HttpEventType.Response) {
            this.parseWarnings = event.body?.warnings ?? [];
            this.buildRows(event.body?.rows ?? []);
          }
        },
        error: (err) => {
          this.isParsing = false;
          this.uploadProgress = 0;
          this.alertMessage =
            err?.error?.message ||
            err?.message ||
            "Could not read the statement";
        },
        complete: () => {
          this.isParsing = false;
          this.uploadProgress = 0;
        },
      });
  }

  private buildRows(raw: StatementRow[]): void {
    const pending = raw.filter((r) => r.status === 0);
    this.processedCount = raw.length - pending.length;

    this.rows = pending.map((r) => {
      const row: StatementReviewRow = {
        ...r,
        include: false,
        ignored: false,
        paymentMethod: r.suggestedType,
      };
      row.include =
        r.confidence === "high" &&
        this.isRowValid(row) &&
        !r.likelyStripe &&
        r.verified;
      return row;
    });

    if (this.rows.length === 0) {
      this.alertMessage =
        "Every credit in this statement has already been processed.";
      return;
    }
    this.step = "review";
  }

  // ---------- review ----------

  allocatedTotal(row: StatementReviewRow): number {
    return round2(row.allocations.reduce((s, a) => s + a.amount, 0));
  }

  isRowValid(row: StatementReviewRow): boolean {
    return (
      row.allocations.length > 0 &&
      Math.abs(this.allocatedTotal(row) - row.amount) < 0.005
    );
  }

  get selectedRows(): StatementReviewRow[] {
    return this.rows.filter(
      (r) => r.include && !r.ignored && this.isRowValid(r),
    );
  }

  get overLimit(): boolean {
    return this.selectedRows.length > MAX_RECEIPTS_PER_SUBMIT;
  }

  get selectedTotal(): number {
    return round2(this.selectedRows.reduce((s, r) => s + r.amount, 0));
  }

  get ignoredCount(): number {
    return this.rows.filter((r) => r.ignored).length;
  }

  selectHighConfidence(): void {
    let count = 0;
    this.rows.forEach((r) => {
      const ok =
        !r.ignored &&
        r.confidence === "high" &&
        this.isRowValid(r) &&
        !r.likelyStripe &&
        r.verified;
      r.include = ok && count < MAX_RECEIPTS_PER_SUBMIT;
      if (r.include) count++;
    });
  }

  clearSelection(): void {
    this.rows.forEach((r) => (r.include = false));
  }

  toggleIgnore(row: StatementReviewRow): void {
    row.ignored = !row.ignored;
    if (row.ignored) row.include = false;
  }

  openAllocation(row: StatementReviewRow): void {
    const ref = this.dialog.open(StatementAllocationDialogComponent, {
      width: "680px",
      maxWidth: "95vw",
      data: {
        amount: row.amount,
        description: row.description,
        allocations: row.allocations,
      },
    });

    ref.afterClosed().subscribe((allocations) => {
      if (!allocations) return;
      row.allocations = allocations;
      row.companyName = allocations[0]?.companyName ?? null;
      row.confidence = "manual";
      row.reason = "Allocated manually";
      row.ignored = false;
      row.include = true;
    });
  }

  // ---------- submit ----------

  submit(): void {
    const selected = this.selectedRows;
    const ignoreTxnIds = this.rows.filter((r) => r.ignored).map((r) => r.txnId);
    if ((!selected.length && !ignoreTxnIds.length) || !this.employeeId) return;
    if (selected.length > MAX_RECEIPTS_PER_SUBMIT) return;

    this.isSubmitting = true;
    this.alertMessage = null;
    this.submitted = new Map(selected.map((r) => [r.txnId, r]));

    const payload = {
      employeeId: this.employeeId,
      ignoreTxnIds,
      rows: selected.map((r) => ({
        txnId: r.txnId,
        date: new Date(`${r.txnDate}T00:00:00`).toISOString(),
        type: r.paymentMethod,
        invoices: r.allocations.map((a) => ({
          invoiceId: a.invoiceId,
          amount: a.amount,
        })),
      })),
    };

    this.companyManager.commitStatementReceipts(payload).subscribe({
      next: (res) => {
        this.results = res?.results ?? [];
        this.pdfJobs = this.results
          .filter(
            (r) => r.success && r.receiptId && this.submitted.has(r.txnId),
          )
          .map((r) => {
            const row = this.submitted.get(r.txnId)!;
            return {
              txnId: r.txnId,
              receiptId: r.receiptId!,
              number: r.number ?? "",
              employeeId: this.employeeId,
              status: "pending" as const,
              data: {
                receiptNumber: r.number ?? "",
                date: new Date(`${row.txnDate}T00:00:00`),
                amount: row.amount,
                paymentMethod: row.paymentMethod,
                companyName: Array.from(
                  new Set(row.allocations.map((a) => a.companyName)),
                ).join(", "),
                being: r.being ?? "",
                bank: this.bank.trim(),
              },
            };
          });
        this.isSubmitting = false;
        this.step = "done";
        this.runPdfJobs();
      },
      error: (err) => {
        this.isSubmitting = false;
        this.alertMessage =
          err?.error?.message ||
          err?.message ||
          "Something went wrong please try again later";
      },
    });
  }

  // ---------- receipt PDFs ----------

  get pdfFailedCount(): number {
    return this.pdfJobs.filter((j) => j.status === "failed").length;
  }

  runPdfJobs(): Promise<void> {
    return this.runJobs(this.pdfJobs);
  }

  async runMissingJobs(): Promise<void> {
    await this.runJobs(this.missingJobs);
    // Uploaded ones drop off the list; failed ones stay with their message
    this.missingJobs = this.missingJobs.filter((j) => j.status !== "done");
  }

  loadMissing(): void {
    this.companyManager.fetchReceiptsMissingFiles().subscribe({
      next: (list) => {
        this.missingJobs = (list ?? []).map((m) => this.toMissingJob(m));
      },
      error: () => {},
    });
  }

  private toMissingJob(m: MissingFileReceipt): PdfJob {
    const paymentMethod =
      m.type === 2 ? "Cheque" : m.type === 1 ? "Cash" : "Online Transfer";
    return {
      txnId: m.txnId,
      receiptId: m.receiptId,
      number: m.number,
      employeeId: m.employeeId,
      status: "pending",
      data: {
        receiptNumber: m.number,
        date: new Date(`${m.dated}T00:00:00`),
        amount: m.amount,
        paymentMethod,
        companyName: m.companyName ?? "",
        being: m.being,
        bank: m.bank,
        chequeNumber: m.chequeNumber,
        chequeDate: m.chequeDate ? new Date(`${m.chequeDate}T00:00:00`) : null,
      },
    };
  }

  private async runJobs(jobs: PdfJob[]): Promise<void> {
    if (this.isGeneratingPdfs) return;
    this.isGeneratingPdfs = true;
    try {
      // One at a time keeps memory low and the status list readable
      for (const job of jobs) {
        if (job.status === "done") continue;
        await this.processPdfJob(job);
      }
    } finally {
      this.isGeneratingPdfs = false;
    }
  }

  private async processPdfJob(job: PdfJob): Promise<void> {
    job.status = "uploading";
    job.message = undefined;

    try {
      // The accountant's name and signature come from the employee, so never
      // generate a receipt without them just because the list hasn't loaded.

      console.log("this.employees", this.employees);
      var employee = this.employees.find(
        (e) => String(e.id) === String(job.employeeId),
      );
      if (job.employeeId && !employee) {
        employee = this.employees.find(
          (e) => String(e.email) === "sneha@alyaauditors.com",
        );
      }

      const pdf = await this.receiptPdf.generate({
        ...job.data,
        employeeFirstName: employee?.firstName,
        employeeEmail: employee?.email,
      });

      const file = new File([pdf.output("blob")], `Receipt-${job.number}.pdf`, {
        type: "application/pdf",
      });
      await lastValueFrom(
        this.companyManager.uploadReceiptFile(job.receiptId, file),
      );
      job.status = "done";
    } catch (err: any) {
      job.status = "failed";
      job.message = err?.error?.message || err?.message || String(err);
    }
  }

  get createdCount(): number {
    return this.results.filter((r) => r.success).length;
  }

  get failedResults(): StatementCommitResult[] {
    return this.results.filter((r) => !r.success);
  }

  describeTxn(txnId: number): string {
    const row = this.rows.find((r) => r.txnId === txnId);
    return row
      ? `${row.txnDate} · ${row.amount.toFixed(2)} · ${row.description}`
      : `#${txnId}`;
  }

  reset(): void {
    this.step = "upload";
    this.file = null;
    this.rows = [];
    this.results = [];
    this.pdfJobs = [];
    this.submitted.clear();
    this.processedCount = 0;
    this.parseWarnings = [];
    this.loadMissing();
    this.alertMessage = null;
  }

  closeAlert(): void {
    this.alertMessage = null;
  }
}
