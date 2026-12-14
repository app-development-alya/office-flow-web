import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormBuilder, FormGroup, ReactiveFormsModule } from "@angular/forms";
import { MatTabsModule } from "@angular/material/tabs";
import { MatCardModule } from "@angular/material/card";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatSnackBar, MatSnackBarModule } from "@angular/material/snack-bar";
import { finalize } from "rxjs";
import { TallyService } from "../../common/services/tally-service";
import { TallySettings, TallyStatus, TallyLedger } from "../../model/tally";
import { TallyLedgersComponent } from "../tally-ledgers/tally-ledgers.component";
import { TallyClientsComponent } from "../tally-clients/tally-clients.component";
import { TallyVouchersComponent } from "../tally-vouchers/tally-vouchers.component";
import { TallyReconcileComponent } from "../tally-reconcile/tally-reconcile.component";
import { TallyItemMappingComponent } from "../tally-item-mapping/tally-item-mapping.component";

@Component({
  selector: "app-tally-settings",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTabsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    TallyLedgersComponent,
    TallyClientsComponent,
    TallyVouchersComponent,
    TallyReconcileComponent,
    TallyItemMappingComponent,
  ],
  templateUrl: "./tally-settings.component.html",
  styleUrls: ["./tally-settings.component.scss"],
})
export class TallySettingsComponent implements OnInit {
  form: FormGroup;
  settings: TallySettings | null = null;
  status: TallyStatus | null = null;
  saving = false;
  testing = false;

  vatOptions: string[] = [];
  cashOptions: string[] = [];
  stripeOptions: string[] = [];
  salesOptions: string[] = [];
  salesGroups: { group: string; names: string[] }[] = [];

  constructor(
    private fb: FormBuilder,
    private tally: TallyService,
    private snack: MatSnackBar,
  ) {
    this.form = this.fb.group({
      companyName: [""],
      vatLedger: [""],
      defaultSalesLedger: [""],
      cashLedger: [""],
      stripeLedger: [""],
    });
  }

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings(): void {
    this.tally.getSettings().subscribe({
      next: (s) => {
        this.settings = s;
        this.form.patchValue({
          companyName: s.companyName ?? "",
          vatLedger: s.vatLedger ?? "",
          cashLedger: s.cashLedger ?? "",
          stripeLedger: s.stripeLedger ?? "",
          defaultSalesLedger: s.defaultSalesLedger ?? "",
        });
        this.loadLedgerOptions();
      },
      error: (e) =>
        this.snack.open(
          e.error?.message ?? "Failed to load Tally settings",
          "Close",
          { duration: 4000 },
        ),
    });
  }

  // refresh the picker lists after a ledger sync
  loadLedgerOptions(): void {
    this.tally.getLedgers().subscribe((ledgers) => {
      const v = this.form.value;
      this.vatOptions = this.pick(ledgers, ["Duties & Taxes"], v.vatLedger);
      this.cashOptions = this.pick(
        ledgers,
        ["Cash-in-Hand", "Bank Accounts"],
        v.cashLedger,
      );
      this.stripeOptions = this.pick(
        ledgers,
        [
          "Bank Accounts",
          "Cash-in-Hand",
          "Current Assets",
          "Loans & Advances (Asset)",
        ],
        v.stripeLedger,
      );
      this.salesOptions = this.pick(
        ledgers,
        [
          "Sales Accounts",
          "Direct Incomes",
          "Indirect Incomes",
          "Service Income",
        ],
        v.defaultSalesLedger,
      );

      const hide = ["Sundry Debtors", "Sundry Creditors"]; // thousands of client ledgers would bury the list
      const groups: { group: string; names: string[] }[] = [];
      ledgers
        .filter((l) => !hide.includes(l.parentGroup ?? ""))
        .forEach((l) => {
          const g = l.parentGroup || "(no group)";
          let entry = groups.find((x) => x.group === g);
          if (!entry) {
            entry = { group: g, names: [] };
            groups.push(entry);
          }
          entry.names.push(l.name);
        });
      const current = this.form.value.defaultSalesLedger;
      if (current && !groups.some((x) => x.names.includes(current))) {
        groups.push({ group: "Saved value", names: [current] }); // keep a saved choice visible
      }
      this.salesGroups = groups
        .map((x) => ({ group: x.group, names: x.names.sort() }))
        .sort((a, b) => a.group.localeCompare(b.group));
    });
  }

  private pick(
    ledgers: TallyLedger[],
    groups: string[],
    current: string,
  ): string[] {
    const names = ledgers
      .filter((l) => l.parentGroup && groups.includes(l.parentGroup))
      .map((l) => l.name);
    if (current && !names.includes(current)) names.unshift(current); // keep a saved value visible
    return names;
  }

  onLedgersSynced(): void {
    this.loadSettings();
  }

  save(): void {
    const companyChanged =
      (this.settings?.companyName ?? "") !==
      (this.form.value.companyName ?? "");
    this.saving = true;
    this.tally
      .saveSettings(this.form.value)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: () => {
          this.snack.open(
            companyChanged
              ? "Saved. Company changed, so sync ledgers again."
              : "Tally settings saved",
            "Close",
            { duration: 4000 },
          );
          this.status = null;
          this.loadSettings();
        },
        error: (e) =>
          this.snack.open(e.error?.message ?? "Failed to save", "Close", {
            duration: 4000,
          }),
      });
  }

  testConnection(): void {
    this.testing = true;
    this.tally
      .getStatus()
      .pipe(finalize(() => (this.testing = false)))
      .subscribe({
        next: (s) => (this.status = s),
        error: (e) =>
          this.snack.open(
            e.error?.message ?? "Connection test failed",
            "Close",
            { duration: 4000 },
          ),
      });
  }
}
