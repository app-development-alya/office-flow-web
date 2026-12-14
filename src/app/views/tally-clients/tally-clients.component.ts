import { AfterViewInit, Component, OnInit, ViewChild } from "@angular/core";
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
import { ClientMatch } from "../../model/tally";
import { TallyService } from "../../common/services/tally-service";

@Component({
  selector: "app-tally-clients",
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
  templateUrl: "./tally-clients.component.html",
  styleUrls: ["./tally-clients.component.scss"],
})
export class TallyClientsComponent implements OnInit, AfterViewInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  columns = ["name", "status", "ledgerName", "ledgerGroup"];
  dataSource = new MatTableDataSource<ClientMatch>([]);
  summary = { total: 0, matched: 0, notInTally: 0, ledgerCount: 0 };
  search = "";
  status = "";
  loading = false;

  constructor(
    private tally: TallyService,
    private snack: MatSnackBar,
  ) {
    this.dataSource.filterPredicate = (row) =>
      (!this.status || row.status === this.status) &&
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
      .getClientMatches()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (r) => {
          this.summary = r.summary;
          this.dataSource.data = r.data;
        },
        error: (e) =>
          this.snack.open(
            e.error?.message ?? "Failed to load clients",
            "Close",
            { duration: 4000 },
          ),
      });
  }

  applyFilter(): void {
    this.dataSource.filter = `${this.search}|${this.status}`;
    this.dataSource.paginator?.firstPage();
  }

  setStatus(s: string): void {
    this.status = s;
    this.applyFilter();
  }
}
