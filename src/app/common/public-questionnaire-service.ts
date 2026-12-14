// services/public-questionnaire.service.ts
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ApiService } from "../common/api.service";
import { PublicQuestionnaire } from "../model/questionnaire";

@Injectable({ providedIn: "root" })
export class PublicQuestionnaireService {
  private endpoint = "public/questionnaire";

  constructor(private apiService: ApiService) {}

  getByToken(token: string): Observable<PublicQuestionnaire> {
    return this.apiService.get<PublicQuestionnaire>(
      `${this.endpoint}/${token}`,
    );
  }

  submit(token: string, answers: Record<string, any>): Observable<any> {
    return this.apiService.post(`${this.endpoint}/${token}/submit`, {
      answers,
    });
  }
}
