import { Injectable } from "@angular/core";
import { Observable } from "rxjs";

import {
  Campaign,
  CampaignResponse,
  CampaignUserResponse,
  toCampaignRequest,
} from "../../../model/campaign";
import { ApiService } from "../../../common/api.service";
import { Pagination } from "../../../model/company-service";
import { CampaignUser } from "./campaign-detail/campaign-detail.component";

@Injectable({
  providedIn: "root",
})
export class CampaignService {
  private endPoint = "campaigns";

  constructor(private apiService: ApiService) {}

  getCampaigns(pagination: Pagination): Observable<CampaignResponse> {
    let url = `${this.endPoint}?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;

    return this.apiService.get<CampaignResponse>(url);
  }

  getCampaignById(id: number): Observable<Campaign> {
    let url = `${this.endPoint}/${id}`;

    return this.apiService.get<Campaign>(url);
  }

  addCampaign(campaign: Campaign): Observable<{ campaign: Campaign }> {
    return this.apiService.post<{ campaign: Campaign }>(
      this.endPoint,
      toCampaignRequest(campaign),
    );
  }

  updateCampaign(campaign: Campaign): Observable<Campaign> {
    return this.apiService.put<Campaign>(
      `${this.endPoint}/${campaign.id}`,
      toCampaignRequest(campaign),
    );
  }

  deleteCampaign(id?: number): Observable<Campaign> {
    return this.apiService.delete<Campaign>(`${this.endPoint}/${id}`);
  }

  sendCampaign(
    campaignId: number,
    userIds?: string[],
  ): Observable<{ campaign: Campaign }> {
    const payload = {
      campaignId: campaignId,
      userIds,
    };
    return this.apiService.post<{ campaign: Campaign }>(
      `${this.endPoint}/send`,
      payload,
    );
  }

  getCampaignUsers(
    campaignId: number,
    pagination: Pagination,
    roles?: String[],
    searchTerm?: string,
  ): Observable<CampaignUserResponse> {
    const payload = {
      campaignIds: campaignId,
      roles: roles,
      search: searchTerm,
    };

    let url = `${this.endPoint}/users/${campaignId}?page=${pagination.currentPage}&pageSize=${pagination.pageSize}`;
    return this.apiService.post<CampaignUserResponse>(url, payload);
  }
}
