import { CommonModule } from "@angular/common";
import { Component, Inject, OnInit } from "@angular/core";
import { FormControl, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  of,
  startWith,
  switchMap,
} from "rxjs";
import { CompanyManager } from "../companies/company.manager";
import { OpenInvoice, StatementAllocation } from "../../model/bank-statement";

export interface AllocationDialogData {
  amount: number;
  description: string;
  allocations: StatementAllocation[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

@Component({
  selector: "app-statement-allocation-dialog",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
  ],
  template: `
    <div class="dialog-head">
      <h2 mat-dialog-title class="dialog-title">Allocate payment</h2>
      <button
        mat-icon-button
        type="button"
        class="icon-btn"
        (click)="dialogRef.close()"
        aria-label="Close"
      >
        <mat-icon>close</mat-icon>
      </button>
    </div>

    <mat-dialog-content class="alloc-content">
      <!-- Transaction summary -->
      <div class="txn-summary">
        <div class="txn-left">
          <span class="label">Bank transaction</span>
          <div class="txn-desc">{{ data.description }}</div>
        </div>
        <div class="txn-right">
          <span class="label">Amount</span>
          <div class="txn-amount">{{ data.amount | number: "1.2-2" }}</div>
        </div>
      </div>

      <!-- Allocation progress -->
      <div class="progress-block">
        <div class="progress-track">
          <div
            class="progress-fill"
            [class.ok]="isBalanced()"
            [class.over]="remaining() < -0.005"
            [style.width.%]="progressPercent()"
          ></div>
        </div>
        <div class="progress-meta">
          <span
            >Allocated {{ allocatedTotal() | number: "1.2-2" }} of
            {{ data.amount | number: "1.2-2" }}</span
          >
          @if (isBalanced()) {
            <span class="badge badge-ok"
              ><mat-icon>check_circle</mat-icon> Balanced</span
            >
          } @else if (remaining() < 0) {
            <span class="badge badge-bad"
              ><mat-icon>error</mat-icon> Over by
              {{ -remaining() | number: "1.2-2" }}</span
            >
          } @else {
            <span class="badge badge-warn"
              ><mat-icon>pending</mat-icon> Remaining
              {{ remaining() | number: "1.2-2" }}</span
            >
          }
        </div>
      </div>

      <!-- Selected invoices -->
      <div class="section-title">
        Selected invoices
        @if (allocations.length) {
          <span class="count">{{ allocations.length }}</span>
        }
      </div>

      @if (allocations.length === 0) {
        <div class="empty">
          <mat-icon>receipt_long</mat-icon>
          <span>No invoices selected yet. Search below to add.</span>
        </div>
      }

      @for (a of allocations; track a.invoiceId) {
        <div class="alloc-row">
          <div class="alloc-info">
            <div class="alloc-number">{{ a.invoiceNumber }}</div>
            <div class="muted">
              {{ a.companyName }} · outstanding
              {{ a.outstanding | number: "1.2-2" }}
            </div>
          </div>
          <input
            class="alloc-input"
            type="number"
            step="0.01"
            [class.invalid]="
              !(a.amount > 0 && a.amount <= a.outstanding + 0.005)
            "
            [(ngModel)]="a.amount"
          />
          <button
            mat-icon-button
            type="button"
            class="icon-btn"
            (click)="remove(a)"
            aria-label="Remove invoice"
          >
            <mat-icon>close</mat-icon>
          </button>
        </div>
      }

      <!-- Add invoice -->
      <div class="section-title">Add invoice</div>
      <mat-form-field
        appearance="outline"
        class="search-field"
        subscriptSizing="dynamic"
      >
        <mat-icon matPrefix class="search-icon">search</mat-icon>
        <mat-label>Search by client or invoice number</mat-label>
        <input matInput [formControl]="search" />
      </mat-form-field>

      <div class="results">
        @if (searching) {
          <div class="muted results-msg">Searching…</div>
        }
        @for (inv of results; track inv.invoiceId) {
          <button
            type="button"
            class="result-row"
            [disabled]="isSelected(inv)"
            (click)="add(inv)"
          >
            <span class="result-main">
              <span class="alloc-number">{{ inv.invoiceNumber }}</span>
              <span class="muted">{{ inv.companyName }}</span>
            </span>
            <span class="result-amount">{{
              inv.outstanding | number: "1.2-2"
            }}</span>
            @if (isSelected(inv)) {
              <span class="added"><mat-icon>check</mat-icon> Added</span>
            } @else {
              <mat-icon class="add-icon">add_circle_outline</mat-icon>
            }
          </button>
        }
        @if (!searching && results.length === 0) {
          <div class="muted results-msg">No open invoices found.</div>
        }
      </div>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button type="button" (click)="dialogRef.close()">
        CANCEL
      </button>
      <button
        mat-flat-button
        color="primary"
        type="button"
        [disabled]="!canSave()"
        (click)="save()"
      >
        SAVE ALLOCATION
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      :host {
        display: block;
        --primary: var(--cui-primary);
        --border: #e3e6ee;
        --muted: #6b7280;
        --soft: #f6f7fb;
        --green: #1a9d55;
        --amber: #b7791f;
        --red: #d64545;
      }

      /* Header */
      .dialog-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 12px 0 0;
      }
      .dialog-title {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        color: var(--primary);
      }

      .icon-btn.mat-mdc-icon-button {
        --mdc-icon-button-state-layer-size: 36px;
        width: 36px;
        height: 36px;
        padding: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--muted);
      }
      .icon-btn .mat-icon {
        margin: 0;
        font-size: 20px;
        width: 20px;
        height: 20px;
        line-height: 20px;
      }

      .alloc-content {
        width: 640px;
        max-width: 100%;
        box-sizing: border-box;
      }

      .label {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--muted);
      }
      .muted {
        font-size: 12px;
        color: var(--muted);
      }

      /* Transaction summary */
      .txn-summary {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
        padding: 14px 16px;
        background: var(--soft);
        border: 1px solid var(--border);
        border-radius: 10px;
      }
      .txn-left {
        min-width: 0;
      }
      .txn-desc {
        margin-top: 2px;
        font-size: 13px;
        font-weight: 500;
        color: #1c1c1c;
        overflow-wrap: anywhere;
      }
      .txn-right {
        text-align: right;
        flex-shrink: 0;
      }
      .txn-amount {
        font-size: 22px;
        font-weight: 700;
        color: var(--primary);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      /* Progress */
      .progress-block {
        margin: 14px 0 4px;
      }
      .progress-track {
        height: 6px;
        background: #e8eaf1;
        border-radius: 999px;
        overflow: hidden;
      }
      .progress-fill {
        height: 100%;
        background: var(--amber);
        border-radius: 999px;
        transition:
          width 0.25s ease,
          background 0.25s;
      }
      .progress-fill.ok {
        background: var(--green);
      }
      .progress-fill.over {
        background: var(--red);
      }
      .progress-meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 8px;
        font-size: 12px;
        color: var(--muted);
      }
      .badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 10px 2px 6px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 600;
      }
      .badge .mat-icon {
        font-size: 14px;
        width: 14px;
        height: 14px;
        line-height: 14px;
      }
      .badge-ok {
        background: #e6f6ec;
        color: var(--green);
      }
      .badge-warn {
        background: #fdf3dc;
        color: var(--amber);
      }
      .badge-bad {
        background: #fdeaea;
        color: var(--red);
      }

      /* Section titles */
      .section-title {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 18px 0 8px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--primary);
      }
      .count {
        padding: 0 8px;
        font-size: 11px;
        background: #eef2ff;
        border-radius: 999px;
      }

      .empty {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 14px;
        font-size: 13px;
        color: var(--muted);
        background: var(--soft);
        border: 1px dashed #c9cfdd;
        border-radius: 8px;
      }
      .empty .mat-icon {
        color: #c5c9d6;
      }

      /* Selected invoice rows */
      .alloc-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 8px 10px 14px;
        margin-bottom: 8px;
        background: #fff;
        border: 1px solid var(--border);
        border-radius: 10px;
      }
      .alloc-info {
        flex: 1;
        min-width: 0;
      }
      .alloc-number {
        font-size: 13px;
        font-weight: 600;
        color: #1c1c1c;
      }
      .alloc-input {
        width: 120px;
        padding: 8px 10px;
        font-size: 13px;
        font-weight: 600;
        text-align: right;
        font-variant-numeric: tabular-nums;
        border: 1px solid #cfd5df;
        border-radius: 6px;
        outline: none;
        transition:
          border-color 0.15s,
          box-shadow 0.15s;
      }
      .alloc-input:focus {
        border-color: var(--primary);
        box-shadow: 0 0 0 3px rgba(var(--cui-primary-rgb), 0.1);
      }
      .alloc-input.invalid {
        border-color: var(--red);
        background: #fffafa;
      }

      /* Search */
      .search-field {
        width: 100%;
      }
      .search-icon {
        color: var(--muted);
        margin-left: 12px;
      }

      /* Results */
      .results {
        max-height: 220px;
        overflow-y: auto;
        margin-top: 10px;
        border: 1px solid var(--border);
        border-radius: 10px;
      }
      .results-msg {
        padding: 14px;
        text-align: center;
      }
      .result-row {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        padding: 10px 14px;
        border: 0;
        border-bottom: 1px solid #eef0f4;
        background: transparent;
        text-align: left;
        cursor: pointer;
        font-family: inherit;
        font-size: 13px;
        transition: background 0.15s;
      }
      .result-row:last-child {
        border-bottom: 0;
      }
      .result-row:hover:not(:disabled) {
        background: #f4f6ff;
      }
      .result-row:disabled {
        cursor: default;
        background: var(--soft);
      }
      .result-main {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 1px;
      }
      .result-amount {
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .add-icon {
        color: var(--primary);
      }
      .added {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        font-size: 12px;
        font-weight: 600;
        color: var(--green);
      }
      .added .mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        line-height: 16px;
      }

      .dialog-actions {
        padding: 12px 24px 16px;
      }

      @media (max-width: 600px) {
        .alloc-content {
          width: 100%;
        }
        .txn-summary {
          flex-direction: column;
          gap: 8px;
        }
        .txn-right {
          text-align: left;
        }
        .alloc-row {
          flex-wrap: wrap;
        }
        .alloc-input {
          width: 100px;
        }
      }
    `,
  ],
})
export class StatementAllocationDialogComponent implements OnInit {
  search = new FormControl("", { nonNullable: true });
  results: OpenInvoice[] = [];
  searching = false;
  allocations: StatementAllocation[] = [];
  constructor(
    public dialogRef: MatDialogRef<StatementAllocationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: AllocationDialogData,
    private companyManager: CompanyManager,
  ) {}

  ngOnInit(): void {
    this.allocations = this.data.allocations.map((a) => ({ ...a }));

    this.search.valueChanges
      .pipe(
        startWith(""),
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((q) => {
          this.searching = true;
          return this.companyManager
            .searchOpenInvoices(q.trim())
            .pipe(catchError(() => of([] as OpenInvoice[])));
        }),
      )
      .subscribe((invoices) => {
        this.results = invoices;
        this.searching = false;
      });
  }

  isSelected(inv: OpenInvoice): boolean {
    return this.allocations.some((a) => a.invoiceId === inv.invoiceId);
  }

  add(inv: OpenInvoice): void {
    if (this.isSelected(inv)) return;
    const amount = round2(
      Math.max(0, Math.min(inv.outstanding, this.remaining())),
    );
    this.allocations.push({
      invoiceId: inv.invoiceId,
      invoiceNumber: inv.invoiceNumber,
      companyId: inv.companyId,
      companyName: inv.companyName,
      outstanding: inv.outstanding,
      amount,
    });
  }

  remove(a: StatementAllocation): void {
    this.allocations = this.allocations.filter(
      (x) => x.invoiceId !== a.invoiceId,
    );
  }

  allocatedTotal(): number {
    return round2(
      this.allocations.reduce((s, a) => s + (Number(a.amount) || 0), 0),
    );
  }

  remaining(): number {
    return round2(this.data.amount - this.allocatedTotal());
  }

  isBalanced(): boolean {
    return Math.abs(this.remaining()) < 0.005;
  }

  canSave(): boolean {
    return (
      this.allocations.length > 0 &&
      this.isBalanced() &&
      this.allocations.every(
        (a) =>
          Number(a.amount) > 0 && Number(a.amount) <= a.outstanding + 0.005,
      )
    );
  }

  save(): void {
    this.dialogRef.close(
      this.allocations.map((a) => ({ ...a, amount: round2(Number(a.amount)) })),
    );
  }

  progressPercent(): number {
    if (!this.data.amount) return 0;
    const pct = (this.allocatedTotal() / this.data.amount) * 100;
    return Math.max(0, Math.min(100, pct));
  }
}
