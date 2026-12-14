import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ApiService } from "../../../../common/api.service";
import { PendingProposalResponse } from "../../../../model/pending-proposal";

@Injectable({
  providedIn: "root",
})
export class ProposalService {
  private endpoint = "generate-proposal";

  constructor(private apiService: ApiService) {}

  getPendingProposals(): Observable<PendingProposalResponse> {
    let url = `${this.endpoint}/get-pending-proposals`;
    return this.apiService.get<PendingProposalResponse>(url);
  }
}
