import {
  AfterViewInit,
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  ViewChild,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatTableDataSource, MatTableModule } from "@angular/material/table";
import { MatPaginator, MatPaginatorModule } from "@angular/material/paginator";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSnackBar, MatSnackBarModule } from "@angular/material/snack-bar";
import { finalize } from "rxjs";
import { TallyService } from "../../common/services/tally-service";
import { TallyLedger } from "../../model/tally";
const SHOWN_GROUPS = ["sundry debtors", "sundry creditors"]; // put this at the top of the file, outside the class
@Component({
  selector: "app-tally-ledgers",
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
  ],
  templateUrl: "./tally-ledgers.component.html",
  styleUrls: ["./tally-ledgers.component.scss"],
})
export class TallyLedgersComponent implements OnInit, AfterViewInit {
  @Input() lastSync: string | null = null;
  @Output() synced = new EventEmitter<void>();
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  columns = ["name", "parentGroup", "closingBalance", "syncedAt"];
  dataSource = new MatTableDataSource<TallyLedger>([]);
  groups: { name: string; count: number }[] = [];
  search = "";
  group = "Sundry Debtors";
  loading = false;
  syncing = false;

  constructor(
    private tally: TallyService,
    private snack: MatSnackBar,
  ) {
    this.dataSource.filterPredicate = (row) =>
      (!this.group || row.parentGroup === this.group) &&
      (!this.search ||
        row.name.toLowerCase().includes(this.search.trim().toLowerCase()));
  }

  ngOnInit(): void {
    this.load();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
  }

  load(): void {
    this.loading = true;
    this.tally
      .getLedgers()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (all) => {
          const rows = all.filter((r) =>
            SHOWN_GROUPS.includes((r.parentGroup ?? "").trim().toLowerCase()),
          );
          this.dataSource.data = rows;
          const counts = new Map<string, number>();
          rows.forEach((r) => {
            const g = r.parentGroup || "(none)";
            counts.set(g, (counts.get(g) ?? 0) + 1);
          });

          const list: { name: string; count: number }[] = [];
          counts.forEach((count, name) => list.push({ name, count }));
          this.groups = list.sort((a, b) => a.name.localeCompare(b.name));
        },
        error: (e) =>
          this.snack.open(
            e.error?.message ?? "Failed to load ledgers",
            "Close",
            { duration: 4000 },
          ),
      });
  }

  applyFilter(): void {
    // the predicate reads this.search / this.group, so just trigger a re-filter
    this.dataSource.filter = `${this.search}|${this.group}`;
    this.dataSource.paginator?.firstPage();
  }

  sync(): void {
    this.syncing = true;
    this.tally
      .syncLedgers()
      .pipe(finalize(() => (this.syncing = false)))
      .subscribe({
        next: (r) => {
          this.snack.open(`Synced ${r.count} ledgers`, "Close", {
            duration: 3000,
          });
          this.load();
          this.synced.emit();
        },
        error: (e) =>
          this.snack.open(e.error?.message ?? "Ledger sync failed", "Close", {
            duration: 5000,
          }),
      });
  }
}
