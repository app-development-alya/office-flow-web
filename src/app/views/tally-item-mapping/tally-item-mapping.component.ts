import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatTableModule } from "@angular/material/table";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatButtonModule, MatIconButton } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSnackBar, MatSnackBarModule } from "@angular/material/snack-bar";
import { forkJoin } from "rxjs";
import { TallyService } from "../../common/services/tally-service";
import { INVOICE_ITEM_OPTIONS } from "../../model/invoice";
import { ItemMapping } from "../../model/tally";

@Component({
  selector: "app-tally-item-mapping",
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
    MatIconButton,
  ],
  templateUrl: "./tally-item-mapping.component.html",
  styleUrls: ["./tally-item-mapping.component.scss"],
})
export class TallyItemMappingComponent implements OnInit {
  columns = ["itemName", "ledgerName"];
  rows: ItemMapping[] = [];
  groups: { group: string; names: string[] }[] = [];
  search = "";
  onlyUnmapped = false;
  editing: string | null = null;
  loading = false;

  constructor(
    private tally: TallyService,
    private snack: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    forkJoin([this.tally.getItemMappings(), this.tally.getLedgers()]).subscribe(
      {
        next: ([items, ledgers]) => {
          const key = (s: string) =>
            s.trim().replace(/\s+/g, " ").toLowerCase();
          const have: Record<string, boolean> = {};
          items.forEach((i) => (have[key(i.itemName)] = true));
          const extra = INVOICE_ITEM_OPTIONS.filter((n) => !have[key(n)]).map(
            (n) => ({ itemName: n, uses: 0, ledgerName: null }) as ItemMapping,
          );
          this.rows = [...items, ...extra];

          const show = [
            "sales accounts",
            "direct incomes",
            "indirect incomes",
            "service income",
          ];
          const groups: { group: string; names: string[] }[] = [];
          ledgers
            .filter((l) =>
              show.includes((l.parentGroup ?? "").trim().toLowerCase()),
            )
            .forEach((l) => {
              const g = l.parentGroup || "(no group)";
              let e = groups.find((x) => x.group === g);
              if (!e) {
                e = { group: g, names: [] };
                groups.push(e);
              }
              e.names.push(l.name);
            });
          this.groups = groups
            .map((x) => ({ group: x.group, names: x.names.sort() }))
            .sort((a, b) => a.group.localeCompare(b.group));
          this.loading = false;
        },
        error: (e) => {
          this.loading = false;
          this.snack.open(
            e.error?.message ?? "Failed to load mappings",
            "Close",
            { duration: 4000 },
          );
        },
      },
    );
  }

  get visible(): ItemMapping[] {
    const q = this.search.trim().toLowerCase();
    return this.rows.filter(
      (r) =>
        (!this.onlyUnmapped || !r.ledgerName) &&
        (!q || r.itemName.toLowerCase().includes(q)),
    );
  }

  get unmappedCount(): number {
    return this.rows.filter((r) => !r.ledgerName).length;
  }

  save(r: ItemMapping, ledger: string): void {
    this.tally.saveItemMapping(r.itemName, ledger || null).subscribe({
      next: (res) => {
        r.ledgerName = res.ledgerName;
        this.editing = null;
      },
      error: (e) =>
        this.snack.open(e.error?.message ?? "Failed to save", "Close", {
          duration: 4000,
        }),
    });
  }
}
