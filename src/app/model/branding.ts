export interface BrandingBankDetails {
  accountHolder: string;
  accountNumber: string;
  bankName: string;
  swiftCode: string;
  iban: string;
}

/**
 * Firm-specific wording in proposals. "{firm}" is replaced with the legal name.
 * Claims a firm must be able to back up are blank by default, and blank ones are left out of the PDF.
 */
export interface ProposalContent {
  aboutFirm: string[];
  purpose: string;
  whatWeDo: string[];
  whyChooseUs: string[];
  /** e.g. approval by a ministry or free zone */
  registrations: string;
  /** e.g. Six Sigma or ISO practices */
  qualityStatement: string;
  credentials: string[];
  indemnityInsurance: string;
}

/** Everything that identifies the firm using this installation. */
export interface Branding {
  appName: string;
  legalName: string;

  /** "#rrggbb". Leave blank to keep the default theme colour. */
  primaryColor: string;
  logoFull: string;
  logoIcon: string;
  favicon: string;

  // Printed on invoices, receipts, credit notes and proposals
  addressLines: string[];
  /** One line, e.g. "P.O. Box 123, Dubai, UAE" */
  shortAddress: string;
  taxNumber: string;
  phone: string;
  mobile: string;
  email: string;
  website: string;
  stampImage: string;
  /** Name printed above "Authorized Signature" */
  signatoryName: string;
  /** Printed under the signatory's name on proposals, e.g. "General Manager" */
  signatoryTitle: string;
  bank: BrandingBankDetails;
  proposal: ProposalContent;
}

export const DEFAULT_BRANDING: Branding = {
  appName: "Office Flow",
  legalName: "Office Flow",
  primaryColor: "",
  logoFull: "assets/branding/logo-full.svg",
  logoIcon: "assets/branding/logo-icon.svg",
  favicon: "assets/branding/logo-icon.svg",
  addressLines: [],
  shortAddress: "",
  taxNumber: "",
  phone: "",
  mobile: "",
  email: "",
  website: "",
  stampImage: "",
  signatoryName: "",
  signatoryTitle: "",
  bank: {
    accountHolder: "",
    accountNumber: "",
    bankName: "",
    swiftCode: "",
    iban: "",
  },
  proposal: {
    aboutFirm: [
      "{firm} provides accounting, tax and business advisory services to companies across the UAE.",
      "We take the time to understand each client's business, so that our work fits their needs.",
    ],
    purpose:
      "Our purpose is to support businesses, entrepreneurs and individuals across the UAE with reliable accounting, planning and advisory services.",
    whatWeDo: [
      "{firm} provides financial and business advisory services that support growth, compliance and decision-making for companies across the UAE.",
    ],
    whyChooseUs: [
      "{firm} goes beyond responding to your requirements. We work with you as a partner in your business.",
    ],
    registrations: "",
    qualityStatement: "",
    credentials: [],
    indemnityInsurance: "",
  },
};

/** Images that fall back to the default when left blank. */
export const DEFAULT_IMAGE_FIELDS = ["logoFull", "logoIcon", "favicon"] as const;

/** GET public/branding, GET branding and PUT branding */
export interface BrandingResponse {
  branding?: Partial<Branding> | null;
}

/** A user's signature as an image data URL, keyed by their login email */
export interface EmployeeSignature {
  email: string;
  image: string;
}

/** GET branding/signatures */
export interface SignaturesResponse {
  signatures?: EmployeeSignature[];
}

/** GET branding/signatures/:email */
export interface SignatureResponse {
  image?: string | null;
}
