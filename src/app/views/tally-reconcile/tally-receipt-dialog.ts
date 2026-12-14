import { Component, Inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatSelectModule } from "@angular/material/select";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { Observable, finalize } from "rxjs";
import {
  PushResponse,
  TallyDepositLedger,
  UpdateResponse,
} from "../../model/tally";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";

export interface ReceiptDialogData {
  mode: "push" | "update";
  number: string;
  ledgers: TallyDepositLedger[];
  initialLedger: string;
  preview: (bankLedger: string) => Observable<PushResponse | UpdateResponse>;
}

@Component({
  selector: "app-tally-receipt-dialog",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <h2 mat-dialog-title>
      {{
        data.mode === "push"
          ? "Post receipt to Tally"
          : "Update receipt in Tally"
      }}
    </h2>
    <mat-dialog-content>
      <p *ngIf="data.mode === 'update'" class="hint">
        Voucher {{ data.number }} will be REPLACED with the portal's version.
        Manual changes made to it in Tally are overwritten. The portal doesn't
        store the bank used originally, so pick the same bank unless you mean to
        move the money.
      </p>

      <mat-form-field appearance="outline" class="full" style="margin-top:12px">
        <mat-label>Deposited to (bank / cash ledger)</mat-label>
        <mat-select [(ngModel)]="ledger" (selectionChange)="load()">
          <mat-option *ngFor="let l of data.ledgers" [value]="l.name">
            {{ l.name }} <span class="grp">· {{ l.parentGroup }}</span>
          </mat-option>
        </mat-select>
      </mat-form-field>

      <div class="loading" *ngIf="loading">
        <mat-spinner diameter="28"></mat-spinner>
        <span>Preparing preview…</span>
      </div>

      <p class="need" *ngIf="needsLedger && !loading">
        Choose the bank or cash ledger this receipt was deposited to.
      </p>
      <p class="err" *ngIf="error">{{ error }}</p>

      <pre class="preview" *ngIf="text && !loading">{{ text }}</pre>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close()">Cancel</button>
      <button
        mat-flat-button
        color="primary"
        [disabled]="!canConfirm"
        (click)="ref.close(ledger)"
      >
        {{ data.mode === "push" ? "Post" : "Update" }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .full {
        width: 100%;
      }
      .grp {
        opacity: 0.6;
        font-size: 12px;
      }
      .hint {
        font-size: 13px;
        margin: 0 0 12px;
      }
      .need {
        font-size: 13px;
        opacity: 0.8;
      }
      .err {
        color: #c62828;
        font-size: 13px;
      }
      .preview {
        white-space: pre-wrap;
        font-size: 13px;
        margin: 12px 0 0;
        font-family: inherit;
      }
      .loading {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        padding: 28px 0;
        font-size: 13px;
        opacity: 0.75;
      }
    `,
  ],
})
export class TallyReceiptDialogComponent implements OnInit {
  ledger = "";
  loading = false;
  error = "";
  needsLedger = false;
  text = "";
  ok = false;
  private token = 0;

  constructor(
    public ref: MatDialogRef<TallyReceiptDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ReceiptDialogData,
  ) {
    this.ledger = data.initialLedger;
  }

  get canConfirm(): boolean {
    return this.ok && !this.loading;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const mine = ++this.token; // ignore out-of-order responses
    this.loading = true;
    this.ok = false;
    this.error = "";
    this.needsLedger = false;
    this.text = "";
    this.data
      .preview(this.ledger)
      .pipe(finalize(() => mine === this.token && (this.loading = false)))
      .subscribe({
        next: (p: any) => {
          if (mine !== this.token) return;
          this.text = this.format(p);
          this.ok = true;
        },
        error: (e) => {
          console.log("error", e);
          if (mine !== this.token) return;
          if (e.error?.code === "LEDGER_REQUIRED") {
            this.needsLedger = true;
          } else {
            // this.error = e.error?.message ?? "Preview failed";
            this.error = `${e}`;
          }
        },
      });
  }

  private format(p: any): string {
    const v = p.voucher;
    const lines = v.lines
      .map((l: any) => `${l.side}  ${l.ledger} — ${l.amount.toFixed(2)}`)
      .join("\n");
    const warn = p.warnings?.length
      ? `\n\nNotes:\n- ${p.warnings.join("\n- ")}`
      : "";
    let now = "";
    if (p.current) {
      const c = p.current;
      now = `Currently in Tally:\n${c.party ?? "—"} · ${c.amount === null ? "—" : c.amount.toFixed(2)} · ${c.date}\n\nAfter the update:\n`;
    }
    return `${now}${v.type} ${v.number} · ${v.date}\nParty: ${v.party}\n${lines}${warn}`;
  }
}
