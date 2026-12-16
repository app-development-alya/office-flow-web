/** AI features the super admin can switch on and off. Mirrors AI_FEATURES in the API. */
export type AiFeature =
  | "chat"
  | "invoiceDraft"
  | "companyDraft"
  | "leadDraft"
  | "statementPdf"
  | "leadDiscovery";

export const AI_FEATURES: { key: AiFeature; label: string; hint: string }[] = [
  { key: "chat", label: "AI assistant", hint: "Ask questions about invoices on the Invoices and Invoice analytics pages" },
  { key: "invoiceDraft", label: "Draft invoices", hint: "Fill in a new invoice from a short description" },
  { key: "companyDraft", label: "Draft clients", hint: "Fill in a new client from pasted text or a trade licence" },
  { key: "leadDraft", label: "Draft leads", hint: "Fill in a new lead from pasted text or a file" },
  { key: "statementPdf", label: "Read PDF bank statements", hint: "Excel and CSV statements work without AI" },
  { key: "leadDiscovery", label: "Leads discovery", hint: "Find and score new leads. Also needs a Google Places key on the server" },
];

export const noAiFeatures = (): Record<AiFeature, boolean> =>
  Object.fromEntries(AI_FEATURES.map(({ key }) => [key, false])) as Record<AiFeature, boolean>;

/** GET branding/ai/status */
export interface AiStatusResponse {
  features?: Record<AiFeature, boolean>;
}

/** GET and PUT branding/ai. The key itself is never returned. */
export interface AiSettings {
  hasApiKey: boolean;
  /** Last 4 characters of the saved key */
  keyHint: string;
  /** Blank uses each feature's built-in model */
  model: string;
  features: Record<AiFeature, boolean>;
  /** What the firm does and who its ideal clients are. Blank uses a general UAE accounting firm profile. */
  firmProfile: string;
}

export interface AiSettingsResponse {
  settings?: AiSettings;
}

/** PUT branding/ai. A blank apiKey keeps the saved one. */
export interface AiSettingsRequest {
  apiKey?: string;
  removeApiKey?: boolean;
  model: string;
  features: Record<AiFeature, boolean>;
  firmProfile: string;
}
