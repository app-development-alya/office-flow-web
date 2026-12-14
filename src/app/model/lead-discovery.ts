// lead-discovery.models.ts  (NEW)
// Mirrors the backend responses of /ai/lead-discovery/*

export interface KnownMatch {
  type: "company" | "lead";
  name: string;
}

export interface PlaceResult {
  placeId: string;
  name: string;
  address: string;
  types: string[];
  primaryType?: string;
  businessStatus?: string;
  duplicate: KnownMatch | null;
}

export interface UsageBucket {
  used: number;
  cap: number;
}

export interface Usage {
  search_pro: UsageBucket;
  details_enterprise: UsageBucket;
}

export interface SearchResponse {
  success: boolean;
  results: PlaceResult[];
  nextPageToken: string | null;
  usage: Usage;
}

export interface LeadReason {
  point: string;
  evidence: string;
  verified: boolean;
}

export interface LeadAnalysis {
  score: number;
  summary: string | null;
  businessType: string | null;
  sizeSignal: "small" | "medium" | "large" | "unknown";
  jurisdiction: "free_zone" | "mainland" | "unknown";
  isCompetitor: boolean;
  trnVisible: boolean;
  suggestedService: string | null;
  openingLine: string | null;
  reasons: LeadReason[];
  unknowns: string[];
}

export interface LeadDraftFields {
  name?: string;
  address?: string;
  phoneNumber?: string;
  email?: string;
  source?: string;
}

export interface EnrichResponse {
  success: boolean;
  placeId: string;
  draft: LeadDraftFields;
  website: string | null;
  analysis: LeadAnalysis | null;
  warnings: string[];
  duplicate: KnownMatch | null;
  suggestedSource: string;
  usage: Usage;
}

export interface SearchQuery {
  category: string;
  area: string;
}
