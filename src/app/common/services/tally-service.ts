import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import {
  TallySettings,
  TallyStatus,
  TallyLedger,
  ClientMatchResponse,
  TallyVoucherResponse,
  ReconcileResponse,
  ReconEntity,
  PushResponse,
  ItemMapping,
  UpdateResponse,
  DepositLedgersResponse,
} from "../../model/tally";
import { ApiService } from "../api.service";

@Injectable({
  providedIn: "root",
})
export class TallyService {
  private endpoint = "tally";

  constructor(private apiService: ApiService) {}

  getSettings(): Observable<TallySettings> {
    return this.apiService.get<TallySettings>(`${this.endpoint}/settings`);
  }

  saveSettings(body: Partial<TallySettings>): Observable<{ message: string }> {
    return this.apiService.put<{ message: string }>(
      `${this.endpoint}/settings`,
      body,
    );
  }

  getStatus(): Observable<TallyStatus> {
    return this.apiService.get<TallyStatus>(`${this.endpoint}/status`);
  }

  getLedgers(): Observable<TallyLedger[]> {
    return this.apiService.get<TallyLedger[]>(`${this.endpoint}/ledgers`);
  }

  syncLedgers(): Observable<{ count: number; syncedAt: string }> {
    return this.apiService.post<{ count: number; syncedAt: string }>(
      `${this.endpoint}/ledgers/sync`,
      {},
    );
  }

  getClientMatches(): Observable<ClientMatchResponse> {
    return this.apiService.get<ClientMatchResponse>(
      `${this.endpoint}/mapping/clients`,
    );
  }

  syncVouchers(
    fromDate: string,
    toDate: string,
  ): Observable<{ count: number; chunks: number; syncedAt: string }> {
    return this.apiService.post<{
      count: number;
      chunks: number;
      syncedAt: string;
    }>(`${this.endpoint}/vouchers/sync`, { fromDate, toDate });
  }

  getVouchers(filter: {
    type?: string;
    search?: string;
    from?: string;
    to?: string;
  }): Observable<TallyVoucherResponse> {
    const q = Object.entries(filter)
      .filter(([, v]) => !!v)
      .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
      .join("&");
    return this.apiService.get<TallyVoucherResponse>(
      `${this.endpoint}/vouchers${q ? "?" + q : ""}`,
    );
  }

  reconcile(
    entity: ReconEntity,
    fromDate: string,
    toDate: string,
    voucherType: string,
  ): Observable<ReconcileResponse> {
    return this.apiService.post<ReconcileResponse>(
      `${this.endpoint}/reconcile/invoices`,
      {
        entity,
        fromDate,
        toDate,
        voucherType,
      },
    );
  }

  pushInvoice(invoiceId: number, dryRun: boolean): Observable<PushResponse> {
    return this.apiService.post<PushResponse>(`${this.endpoint}/push/invoice`, {
      invoiceId,
      dryRun,
    });
  }

  getItemMappings(): Observable<ItemMapping[]> {
    return this.apiService.get<ItemMapping[]>(`${this.endpoint}/mapping/items`);
  }

  saveItemMapping(
    itemName: string,
    ledgerName: string | null,
  ): Observable<{ message: string; ledgerName: string | null }> {
    return this.apiService.put<{ message: string; ledgerName: string | null }>(
      `${this.endpoint}/mapping/items`,
      { itemName, ledgerName },
    );
  }

  ackInvoice(
    invoiceId: number,
    entity: ReconEntity = "INVOICE",
  ): Observable<{ message: string }> {
    return this.apiService.post<{ message: string }>(
      `${this.endpoint}/push/invoice/ack`,
      { invoiceId, entity },
    );
  }

  updateInvoice(
    invoiceId: number,
    dryRun: boolean,
  ): Observable<UpdateResponse> {
    return this.apiService.post<UpdateResponse>(
      `${this.endpoint}/push/invoice/update`,
      { invoiceId, dryRun },
    );
  }

  pushCreditNote(
    creditNoteId: number,
    dryRun: boolean,
  ): Observable<PushResponse> {
    return this.apiService.post<PushResponse>(
      `${this.endpoint}/push/credit-note`,
      { creditNoteId, dryRun },
    );
  }

  updateCreditNote(
    creditNoteId: number,
    dryRun: boolean,
  ): Observable<UpdateResponse> {
    return this.apiService.post<UpdateResponse>(
      `${this.endpoint}/push/credit-note/update`,
      { creditNoteId, dryRun },
    );
  }

  getReceiptDepositLedgers(): Observable<DepositLedgersResponse> {
    return this.apiService.get<DepositLedgersResponse>(
      `${this.endpoint}/push/receipt/ledgers`,
    );
  }

  pushReceipt(
    receiptId: number,
    bankLedger: string,
    dryRun: boolean,
  ): Observable<PushResponse> {
    return this.apiService.post<PushResponse>(`${this.endpoint}/push/receipt`, {
      receiptId,
      bankLedger,
      dryRun,
    });
  }

  updateReceipt(
    receiptId: number,
    bankLedger: string,
    dryRun: boolean,
  ): Observable<UpdateResponse> {
    return this.apiService.post<UpdateResponse>(
      `${this.endpoint}/push/receipt/update`,
      { receiptId, bankLedger, dryRun },
    );
  }
}
