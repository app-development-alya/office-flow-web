import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { FtaAccount, FtaAccountPayload } from "../../../model/fta-account";
import { ApiService } from "../../../common/api.service";

@Injectable({ providedIn: "root" })
export class FtaAccountService {
  constructor(private apiService: ApiService) {}

  private url(companyId: string) {
    return `companies/${companyId}/fta-account`; // adjust if your endpoint differs
  }

  get(companyId: string): Observable<FtaAccount | null> {
    return this.apiService.get<FtaAccount | null>(this.url(companyId));
  }

  save(companyId: string, payload: FtaAccountPayload) {
    return this.apiService.put<{ message: string }>(
      this.url(companyId),
      payload,
    );
  }

  reveal(companyId: string): Observable<{ password: string }> {
    return this.apiService.post<{ password: string }>(
      `${this.url(companyId)}/reveal`,
      {},
    );
  }

  delete(companyId: string) {
    return this.apiService.delete<{ message: string }>(this.url(companyId));
  }
}
