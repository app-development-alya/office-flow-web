import { AfterViewInit, Component, ViewChild } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatTableDataSource, MatTableModule } from "@angular/material/table";
import { MatPaginator, MatPaginatorModule } from "@angular/material/paginator";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatButtonModule, MatIconButton } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSnackBar, MatSnackBarModule } from "@angular/material/snack-bar";
import { finalize } from "rxjs";
import {
  ReconcileResponse,
  ReconcileRow,
  ReconEntity,
} from "../../model/tally";
import { TallyService } from "../../common/services/tally-service";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatNativeDateModule } from "@angular/material/core";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";
import { MatDialog } from "@angular/material/dialog";
import { TallyReceiptDialogComponent } from "./tally-receipt-dialog";

const ymd = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const DEFAULT_TYPE: Record<ReconEntity, string> = {
  INVOICE: "Sales",
  CREDIT_NOTE: "Credit Note",
  RECEIPT: "Receipt",
};
const DOC_LABEL: Record<ReconEntity, string> = {
  INVOICE: "Invoice",
  CREDIT_NOTE: "Credit note",
  RECEIPT: "Receipt",
};

const toYmd = (d: Date | string): string => {
  if (typeof d === "string") return d;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const BANK_LAST_KEY = "tally-receipt-bank-last";
const bankKey = (id: number) => `tally-receipt-bank:${id}`;
const monthSpan = (d1: string, d2: string) => {
  const lo = d1 < d2 ? d1 : d2;
  const hi = d1 < d2 ? d2 : d1;
  const [y1, m1] = lo.split("-").map(Number);
  const [y2, m2] = hi.split("-").map(Number);
  return {
    from: `${y1}-${String(m1).padStart(2, "0")}-01`,
    to: `${y2}-${String(m2).padStart(2, "0")}-${String(new Date(y2, m2, 0).getDate()).padStart(2, "0")}`,
  };
};

@Component({
  selector: "app-tally-reconcile",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatSnackBarModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatDatepickerModule,
    MatNativeDateModule,
  ],
  templateUrl: "./tally-reconcile.component.html",
  styleUrls: ["./tally-reconcile.component.scss"],
})
export class TallyReconcileComponent implements AfterViewInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  columns = [
    "status",
    "invoiceNumber",
    "invoiceDate",
    "party",
    "total",
    "tallyParty",
    "tallyAmount",
    "notes",
    "actions",
  ];
  dataSource = new MatTableDataSource<ReconcileRow>([]);
  result: ReconcileResponse | null = null;

  to: Date | null = new Date();
  from: Date | null = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 3);
    return d;
  })();
  voucherType = "Sales";
  voucherTypes: string[] = ["Sales"];
  status = "";
  search = "";
  loading = false;
  entity: ReconEntity = "INVOICE";
  pushing: number | null = null;
  ranFrom = "";
  ranTo = "";
  busyText = "";

  constructor(
    private tally: TallyService,
    private snack: MatSnackBar,
    private dialog: MatDialog,
  ) {
    this.dataSource.filterPredicate = (r) =>
      (!this.status ||
        (this.status === "EDITED" ? !!r.edited : r.status === this.status)) &&
      (!this.search ||
        r.invoiceNumber
          .toLowerCase()
          .includes(this.search.trim().toLowerCase()) ||
        (r.party ?? r.tallyParty ?? "")
          .toLowerCase()
          .includes(this.search.trim().toLowerCase()));

    this.run();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
  }

  run(): void {
    if (!this.from || !this.to) return;

    const f = toYmd(this.from);
    const t = toYmd(this.to);
    this.ranFrom = f;
    this.ranTo = t;
    this.loading = true;
    this.tally
      .reconcile(this.entity, f, t, this.voucherType)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (r) => {
          this.result = r;
          this.dataSource.data = r.data;
          this.voucherTypes = Array.from(
            new Set([DEFAULT_TYPE[this.entity], ...r.voucherTypes]),
          );
          this.applyFilter();
        },
        error: (e) =>
          this.snack.open(e.error?.message ?? "Reconcile failed", "Close", {
            duration: 5000,
          }),
      });
  }

  setStatus(s: string): void {
    this.status = s;
    this.applyFilter();
  }

  applyFilter(): void {
    this.dataSource.filter = `${this.status}|${this.search}`;
    this.dataSource.paginator?.firstPage();
  }

  get warning(): string {
    if (!this.result) return "";
    const c = this.result.cache;
    if (!c || c.voucherCount === 0) {
      return `No “${this.voucherType}” vouchers are synced yet, so every row shows as missing. Sync vouchers first.`;
    }
    if (!c.to) {
      return "No recent voucher sync is recorded. Sync vouchers first, or rows may show as missing only because they aren't synced.";
    }
    if (c.from && this.ranFrom < c.from) {
      return `Your range starts before the oldest synced voucher (${c.from}). Earlier rows may show as missing only because they aren't synced.`;
    }
    if (this.ranTo > c.to) {
      return `Vouchers were last synced on ${c.to}. Anything booked in Tally after that may be missing here. Sync vouchers to refresh.`;
    }
    return "";
  }

  label(s: string): string {
    return (
      {
        MATCHED: "Matched",
        MISMATCH: "Mismatch",
        MISSING: "Not in Tally",
        ONLY_IN_TALLY: "Only in Tally",
      }[s] ?? s
    );
  }

  get docLabel(): string {
    return DOC_LABEL[this.entity];
  }

  onEntityChange(): void {
    this.voucherType = DEFAULT_TYPE[this.entity];
    this.voucherTypes = [this.voucherType];
    this.result = null;
    this.dataSource.data = [];
    this.status = "";
    this.ranFrom = "";
    this.ranTo = "";
    this.run();
  }

  canPush(r: ReconcileRow): boolean {
    return (
      (this.entity === "INVOICE" ||
        this.entity === "CREDIT_NOTE" ||
        this.entity === "RECEIPT") &&
      r.status === "MISSING" &&
      !!r.invoiceId &&
      !r.pushed
    );
  }

  push(r: ReconcileRow): void {
    if (this.entity === "RECEIPT") return this.receiptAction(r, "push");
    if (!r.invoiceId || this.pushing !== null) return;
    const id = r.invoiceId;
    const call = (dry: boolean) =>
      this.entity === "CREDIT_NOTE"
        ? this.tally.pushCreditNote(id, dry)
        : this.tally.pushInvoice(id, dry);

    this.pushing = id;
    this.busyText = "Preparing preview…";
    const fail = (e: any) => {
      this.pushing = null;
      this.busyText = "";
      this.snack.open(e ?? "Push failed", "Close", {
        duration: 7000,
      });
    };

    call(true).subscribe({
      error: fail,
      next: (p) => {
        this.busyText = "";
        const v = p.voucher;
        const lines = v.lines
          .map((l) => `${l.side}  ${l.ledger} — ${l.amount.toFixed(2)}`)
          .join("\n");
        const warn = p.warnings.length
          ? `\n\nNotes:\n- ${p.warnings.join("\n- ")}`
          : "";

        const dialogRef = this.dialog.open(ConfirmDialogComponent, {
          width: "480px",
          data: {
            title: "Post to Tally",
            message: `${v.type} ${v.number} · ${v.date}\nParty: ${v.party}\n\n${lines}${warn}`,
          },
        });

        dialogRef.afterClosed().subscribe((ok) => {
          if (!ok) {
            this.pushing = null;
            return;
          }
          this.busyText = `Posting ${v.number} to Tally…`;
          call(false).subscribe({
            error: fail,
            next: () => {
              this.snack.open(`Posted ${v.number} to Tally`, "Close", {
                duration: 4000,
              });
              // const [y, m] = v.date.split("-").map(Number);
              // const mm = String(m).padStart(2, "0");
              // const last = String(new Date(y, m, 0).getDate()).padStart(2, "0");
              // this.resyncAndRefresh(
              //   `${y}-${mm}-01`,
              //   `${y}-${mm}-${last}`,
              //   "Posted, but the voucher re-sync failed",
              // );
              this.pushing = null;
              this.busyText = "";
              this.run();
            },
          });
        });
      },
    });
  }

  ack(r: ReconcileRow): void {
    if (!r.invoiceId) return;
    this.tally.ackInvoice(r.invoiceId, this.entity).subscribe({
      next: () => {
        this.snack.open("Marked as reviewed", "Close", { duration: 3000 });
        this.run();
      },
      error: (e) =>
        this.snack.open(e ?? "Failed", "Close", {
          duration: 5000,
        }),
    });
  }

  canUpdate(r: ReconcileRow): boolean {
    return (
      (this.entity === "INVOICE" ||
        this.entity === "CREDIT_NOTE" ||
        this.entity === "RECEIPT") &&
      !!r.invoiceId &&
      !!r.pushed &&
      (!!r.edited || r.status === "MISMATCH")
    );
  }

  update(r: ReconcileRow): void {
    if (this.entity === "RECEIPT") return this.receiptAction(r, "update");
    if (!r.invoiceId || this.pushing !== null) return;
    const id = r.invoiceId;

    const call = (dry: boolean) =>
      this.entity === "CREDIT_NOTE"
        ? this.tally.updateCreditNote(id, dry)
        : this.tally.updateInvoice(id, dry);

    this.pushing = id;
    this.busyText = "Preparing preview…";
    const fail = (e: any) => {
      this.pushing = null;
      this.busyText = "";
      this.snack.open(e ?? "Update failed", "Close", {
        duration: 8000,
      });
    };

    call(true).subscribe({
      error: fail,
      next: (p) => {
        this.busyText = "";
        const v = p.voucher;
        const c = p.current;
        const nowInTally = `${c.party ?? "—"} · ${c.amount === null ? "—" : c.amount.toFixed(2)} · ${c.date}`;
        const lines = v.lines
          .map((l) => `${l.side}  ${l.ledger} — ${l.amount.toFixed(2)}`)
          .join("\n");
        const warn = p.warnings.length
          ? `\n\nNotes:\n- ${p.warnings.join("\n- ")}`
          : "";

        const dialogRef = this.dialog.open(ConfirmDialogComponent, {
          width: "520px",
          data: {
            title: "Update voucher in Tally",
            message: `Voucher ${c.number} will be REPLACED with the portal's version. Any manual changes made to it in Tally are overwritten.\n\nCurrently in Tally:\n${nowInTally}\n\nAfter the update:\n${v.type} ${v.number} · ${v.date}\nParty: ${v.party}\n${lines}${warn}`,
          },
        });

        dialogRef.afterClosed().subscribe((ok) => {
          if (!ok) {
            this.pushing = null;
            return;
          }
          this.busyText = `Updating ${v.number} in Tally…`;
          call(false).subscribe({
            error: fail,
            next: (res) => {
              this.snack.open(
                `Updated ${res.voucher.number} in Tally`,
                "Close",
                {
                  duration: 4000,
                },
              );

              this.pushing = null;
              this.busyText = "";
              this.run();
              // const lo = res.oldDate < res.newDate ? res.oldDate : res.newDate;
              // const hi = res.oldDate < res.newDate ? res.newDate : res.oldDate;
              // const [y1, m1] = lo.split("-").map(Number);
              // const [y2, m2] = hi.split("-").map(Number);
              // const from = `${y1}-${String(m1).padStart(2, "0")}-01`;
              // const to = `${y2}-${String(m2).padStart(2, "0")}-${String(new Date(y2, m2, 0).getDate()).padStart(2, "0")}`;
              // this.resyncAndRefresh(
              //   from,
              //   to,
              //   "Updated, but the voucher re-sync failed",
              // );
            },
          });
        });
      },
    });
  }

  private resyncAndRefresh(from: string, to: string, failText: string): void {
    this.busyText = "Syncing vouchers from Tally… this can take up to a minute";
    this.tally
      .syncVouchers(from, to)
      .pipe(
        finalize(() => {
          this.pushing = null;
          this.busyText = "";
          this.run(); // sets loading = true straight away, so the bar never disappears in between
        }),
      )
      .subscribe({
        error: () => this.snack.open(failText, "Close", { duration: 5000 }),
      });
  }

  private receiptAction(r: ReconcileRow, mode: "push" | "update"): void {
    if (!r.invoiceId || this.pushing !== null) return;
    const id = r.invoiceId;

    this.pushing = id;
    this.busyText = "Loading bank ledgers…";
    const fail = (e: any) => {
      this.pushing = null;
      this.busyText = "";
      this.snack.open(
        e.error?.message ?? (mode === "push" ? "Push failed" : "Update failed"),
        "Close",
        { duration: 8000 },
      );
    };

    this.tally.getReceiptDepositLedgers().subscribe({
      error: fail,
      next: (d) => {
        this.busyText = "";
        if (!d.ledgers.length) {
          this.pushing = null;
          this.snack.open(
            "No bank or cash ledgers are synced. Sync ledgers first.",
            "Close",
            { duration: 6000 },
          );
          return;
        }

        const call = (dry: boolean, ledger: string) =>
          mode === "push"
            ? this.tally.pushReceipt(id, ledger, dry)
            : this.tally.updateReceipt(id, ledger, dry);

        // prefer the bank used for this receipt, then the last bank used
        const has = (n: string | null) =>
          !!n && d.ledgers.some((l) => l.name === n);
        const forThis = localStorage.getItem(bankKey(id));
        const last = localStorage.getItem(BANK_LAST_KEY);
        const initialLedger = has(forThis) ? forThis! : has(last) ? last! : "";

        const ref = this.dialog.open(TallyReceiptDialogComponent, {
          width: "560px",
          data: {
            mode,
            number: r.invoiceNumber,
            ledgers: d.ledgers.filter(
              (ledger) => ledger.name.toLowerCase() !== "share capital",
            ),
            initialLedger,
            preview: (ledger: string) => call(true, ledger),
          },
        });

        ref.afterClosed().subscribe((ledger: string | undefined) => {
          if (ledger === undefined) {
            this.pushing = null;
            return;
          }
          this.busyText =
            mode === "push"
              ? `Posting ${r.invoiceNumber} to Tally…`
              : `Updating ${r.invoiceNumber} in Tally…`;
          call(false, ledger).subscribe({
            error: fail,
            next: (res: any) => {
              if (ledger) {
                localStorage.setItem(bankKey(id), ledger);
                localStorage.setItem(BANK_LAST_KEY, ledger);
              }
              this.snack.open(
                `${mode === "push" ? "Posted" : "Updated"} ${res.voucher.number} ${mode === "push" ? "to" : "in"} Tally`,
                "Close",
                { duration: 4000 },
              );

              this.pushing = null;
              this.busyText = "";
              this.run();
              // const a = res.oldDate ?? res.voucher.date;
              // const b = res.newDate ?? res.voucher.date;
              // const span = monthSpan(a, b);
              // this.resyncAndRefresh(
              //   span.from,
              //   span.to,
              //   `${mode === "push" ? "Posted" : "Updated"}, but the voucher re-sync failed`,
              // );
            },
          });
        });
      },
    });
  }

  get stale(): boolean {
    const c = this.result?.cache;
    if (!c) return false;
    return c.syncAgeMin == null || c.syncAgeMin > (c.freshMin ?? 60);
  }

  get syncAgeText(): string {
    const m = this.result?.cache?.syncAgeMin;
    if (m == null) return "never";
    if (m < 60) return `${m} min ago`;
    const h = Math.floor(m / 60);
    return h < 24 ? `${h} h ago` : `${Math.floor(h / 24)} d ago`;
  }

  syncNow(): void {
    if (this.busyText || !this.ranFrom) return;
    this.resyncAndRefresh(this.ranFrom, this.ranTo, "Voucher sync failed");
  }
}
