import { Component, Input, OnInit, Output, EventEmitter } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatTableModule } from "@angular/material/table";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSnackBar, MatSnackBarModule } from "@angular/material/snack-bar";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatNativeDateModule } from "@angular/material/core";
import { finalize } from "rxjs";
import { TallyVoucher } from "../../model/tally";
import { TallyService } from "../../common/services/tally-service";

const ymd = (d: Date | null): string => {
  if (!d) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

@Component({
  selector: "app-tally-vouchers",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatDatepickerModule,
    MatNativeDateModule,
  ],
  templateUrl: "./tally-vouchers.component.html",
  styleUrls: ["./tally-vouchers.component.scss"],
})
export class TallyVouchersComponent implements OnInit {
  @Input() lastSync: string | null = null;
  @Output() synced = new EventEmitter<void>();

  columns = [
    "voucherDate",
    "voucherType",
    "voucherNumber",
    "partyLedger",
    "amount",
  ];
  rows: TallyVoucher[] = [];
  types: { voucherType: string; count: number }[] = [];

  // Material datepicker works with Date objects; converted to yyyy-mm-dd for the API
  from: Date | null = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1,
  );
  to: Date | null = new Date();
  type = "Sales";
  search = "";
  loading = false;
  syncing = false;

  constructor(
    private tally: TallyService,
    private snack: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.tally
      .getVouchers({
        type: this.type,
        search: this.search,
        from: ymd(this.from),
        to: ymd(this.to),
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (r) => {
          this.rows = r.data;
          this.types = r.types.filter(
            (t) =>
              t.voucherType === "Sales" ||
              t.voucherType === "Receipt" ||
              t.voucherType === "Credit Note",
          );
        },
        error: (e) =>
          this.snack.open(
            e.error?.message ?? "Failed to load vouchers",
            "Close",
            { duration: 4000 },
          ),
      });
  }

  sync(): void {
    if (!this.from || !this.to) return;
    this.syncing = true;
    this.tally
      .syncVouchers(ymd(this.from), ymd(this.to))
      .pipe(finalize(() => (this.syncing = false)))
      .subscribe({
        next: (r) => {
          this.snack.open(`Synced ${r.count} vouchers`, "Close", {
            duration: 3000,
          });
          this.load();
          this.synced.emit();
        },
        error: (e) =>
          this.snack.open(e.error?.message ?? "Voucher sync failed", "Close", {
            duration: 6000,
          }),
      });
  }
}
