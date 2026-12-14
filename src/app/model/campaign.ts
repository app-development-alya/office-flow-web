import { CampaignUser } from "../views/marketing/campaigns/campaign-detail/campaign-detail.component";
import { Pagination } from "./company-service";

export interface Campaign {
  id?: number;
  name?: string;
  title?: string;
  body?: string;
  sendCount?: number;
  totalSent?: number;
  lastSentAt?: string;
}

export interface CampaignResponse {
  data?: Campaign[];
  pagination?: Pagination;
}

export interface CampaignRequest {
  id?: number;
  name?: string;
  title?: string;
  body?: string;
}

export function toCampaignRequest(campaign: Campaign): CampaignRequest {
  return {
    id: campaign.id,
    name: campaign.name,
    title: campaign.title,
    body: campaign.body,
  };
}

export interface CampaignUserResponse {
  data?: CampaignUser[];
  pagination?: Pagination;
}
