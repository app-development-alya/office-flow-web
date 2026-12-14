import { Component, Inject, OnInit, inject } from "@angular/core";
import { CommonModule, formatDate } from "@angular/common";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSnackBar } from "@angular/material/snack-bar";
import { CompanyManager } from "../../companies/company.manager";
import { MatButtonToggleModule } from "@angular/material/button-toggle";

interface FieldDiff {
  label: string;
  before: string;
  after: string;
  changed: boolean;
}
interface ItemRow {
  before?: any;
  after?: any;
  changed: boolean;
  kind: "same" | "changed" | "added" | "removed";
}

const USD_TO_AED = 3.6725; // same constant the backend uses

@Component({
  selector: "app-invoice-edit-request-review",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatButtonToggleModule,
  ],
  templateUrl: "./invoice-edit-request-review.component.html",
  styleUrl: "./invoice-edit-request-review.component.scss",
})
export class InvoiceEditRequestReviewComponent implements OnInit {
  private dialogRef = inject(MatDialogRef<InvoiceEditRequestReviewComponent>);
  private snackBar = inject(MatSnackBar);

  request: any;
  fields: FieldDiff[] = [];
  itemRows: ItemRow[] = [];
  totalBefore = 0;
  totalAfter = 0;
  isLoading = true;
  isActing = false;
  error: string | null = null;
  note = new FormControl("");

  constructor(
    private manager: CompanyManager,
    @Inject(MAT_DIALOG_DATA) public data: { requestId: string },
  ) {}

  get isPending() {
    return this.request?.status === "PENDING";
  }
  get changedCount() {
    return (
      this.fields.filter((f) => f.changed).length +
      this.itemRows.filter((r) => r.changed).length
    );
  }

  ngOnInit() {
    this.manager.getEditRequest(this.data.requestId).subscribe({
      next: (r) => {
        this.request = r;
        this.buildDiff(r.snapshot, r.payload);
        this.isLoading = false;
      },
      error: (e) => {
        this.isLoading = false;
        this.error = e?.message || "Failed to load request";
      },
    });
  }

  // ---------- diff ----------
  private date(v: any) {
    return v ? formatDate(v, "dd/MM/yyyy", "en-US") : "—";
  }
  private txt(v: any) {
    return v === null || v === undefined || v === "" ? "—" : String(v);
  }
  private yesNo(v: any) {
    return Number(v) === 1 || v === true ? "Yes" : "No";
  }
  private cur(v: any) {
    return Number(v) === 1 || v === true ? "USD" : "AED";
  }

  private buildDiff(s: any, p: any) {
    const f = (label: string, before: string, after: string): FieldDiff => ({
      label,
      before,
      after,
      changed: before !== after,
    });
    this.fields = [
      f("Invoice number", this.txt(s.invoiceNumber), this.txt(p.invoiceNumber)),
      f("Invoice date", this.date(s.invoiceDate), this.date(p.invoiceDate)),
      f("Due date", this.date(s.dueDate), this.date(p.dueDate)),
      f("TRN", this.txt(s.transactionNumber), this.txt(p.trnNumber)),
      f("Terms", this.txt(s.terms), this.txt(p.terms)),
      f("Subject", this.txt(s.subject), this.txt(p.subject)),
      f("Currency", this.cur(s.isUSD), this.cur(p.isUSD)),
      f(
        "For consultancy",
        this.yesNo(s.isForConsultancy),
        this.yesNo(p.isForConsultancy),
      ),
    ];

    const oldItems: any[] = s.items ?? [];
    const newItems: any[] = p.items ?? [];
    const same = (a: any, b: any) =>
      (a.item ?? "") === (b.item ?? "") &&
      Number(a.quantity) === Number(b.quantity) &&
      Number(a.rate) === Number(b.rate) &&
      Number(a.vat) === Number(b.vat) &&
      Number(a.grossAmount) === Number(b.grossAmount) &&
      Number(a.total) === Number(b.total);

    const len = Math.max(oldItems.length, newItems.length);
    this.itemRows = Array.from({ length: len }, (_, i) => {
      const before = oldItems[i],
        after = newItems[i];
      if (before && !after)
        return { before, changed: true, kind: "removed" as const };
      if (!before && after)
        return { after, changed: true, kind: "added" as const };
      const eq = same(before, after);
      return {
        before,
        after,
        changed: !eq,
        kind: eq ? ("same" as const) : ("changed" as const),
      };
    });

    // backend stores totals in AED (USD invoices are multiplied by 3.6725)
    this.totalBefore = Number(s.total ?? 0);
    const sum = newItems.reduce((a, i) => a + Number(i.total || 0), 0);
    this.totalAfter = Number(p.isUSD) === 1 ? sum * USD_TO_AED : sum;
  }

  // ---------- actions ----------
  approve() {
    this.isActing = true;
    this.manager
      .approveEditRequest(this.request.id, this.note.value?.trim() || undefined)
      .subscribe({
        next: (res) => {
          this.snackBar.open(
            res?.warning || "Edit approved and applied",
            "Close",
            { duration: 6000 },
          );
          this.dialogRef.close(true);
        },
        error: (e) => this.fail(e),
      });
  }

  reject() {
    const note = this.note.value?.trim();
    if (!note) {
      this.note.setErrors({ required: true });
      this.note.markAsTouched();
      return;
    }
    this.isActing = true;
    this.manager.rejectEditRequest(this.request.id, note).subscribe({
      next: () => {
        this.snackBar.open("Edit request rejected", "Close", {
          duration: 5000,
        });
        this.dialogRef.close(true);
      },
      error: (e) => this.fail(e),
    });
  }

  private fail(e: any) {
    this.isActing = false;
    this.snackBar.open(
      e?.message || "Something went wrong, please try again",
      "Close",
      { duration: 6000 },
    );
  }

  close() {
    this.dialogRef.close(false);
  }

  view: "changes" | "all" = "changes";

  get visibleFields() {
    return this.view === "all"
      ? this.fields
      : this.fields.filter((f) => f.changed);
  }
  get delta() {
    return this.totalAfter - this.totalBefore;
  }

  cellChanged(r: ItemRow, key: string): boolean {
    if (r.kind !== "changed") return false;
    const a = r.before?.[key],
      b = r.after?.[key];
    return key === "item" ? (a ?? "") !== (b ?? "") : Number(a) !== Number(b);
  }

  initials(name?: string): string {
    return (name ?? "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("");
  }
}
