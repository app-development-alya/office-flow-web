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

export type MailCategory = "account" | "billing" | "proposals" | "services" | "hr";

/** Kinds of email that can each have their own account, sender name and copies. Mirrors CATEGORY_OF in the API. */
export const MAIL_CATEGORIES: { key: MailCategory; label: string; hint: string }[] = [
  { key: "account", label: "Logins & accounts", hint: "Welcome emails, new user sign-ups and password resets" },
  { key: "billing", label: "Billing", hint: "Invoices, payment reminders, receipts and credit notes" },
  { key: "proposals", label: "Proposals & leads", hint: "Proposals, follow-ups and questionnaires" },
  { key: "services", label: "Services & reports", hint: "Completed services, reports and VAT deregistration" },
  { key: "hr", label: "HR", hint: "Resignation requests" },
];

/** How one kind of email is sent */
export interface MailRoute {
  /** A saved email account. Null means the default account. */
  accountId: number | null;
  /** Blank means the general sender name */
  senderName: string;
  /** Copied on every email of this kind (production only) */
  cc: string[];
}

/** Who emails come from and who is copied on them. Only super admins can read these. */
export interface BrandingEmailSettings {
  /** Display name on outgoing emails. Blank means the legal name. */
  senderName: string;
  routes: Record<MailCategory, MailRoute>;
}

export const emptyMailRoutes = (): Record<MailCategory, MailRoute> =>
  Object.fromEntries(
    MAIL_CATEGORIES.map(({ key }): [MailCategory, MailRoute] => [
      key,
      { accountId: null, senderName: "", cc: [] },
    ]),
  ) as Record<MailCategory, MailRoute>;

/** An account emails are sent through. The password is only ever sent, never read back. */
export interface MailAccount {
  id: number;
  label: string;
  email: string;
  host: string;
  port: number;
  /** true: SSL/TLS from the start (port 465). false: STARTTLS (port 587). */
  secure: boolean;
  username: string;
  isDefault: boolean;
}

/** POST branding/mail-accounts and PUT branding/mail-accounts/:id. A blank password keeps the saved one. */
export type MailAccountRequest = Omit<MailAccount, "id" | "isDefault"> & {
  password?: string;
  isDefault?: boolean;
};

/** GET, POST, PUT and DELETE branding/mail-accounts all return the full list */
export interface MailAccountsResponse {
  accounts?: MailAccount[];
}

/** Server settings filled in when a provider is picked */
export const MAIL_PRESETS: {
  key: string;
  label: string;
  host: string;
  port: number;
  secure: boolean;
  hint: string;
}[] = [
  {
    key: "google",
    label: "Gmail / Google Workspace",
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    hint: "Use an app password (Google Account → Security → 2-Step Verification → App passwords), not the normal password.",
  },
  {
    key: "microsoft",
    label: "Microsoft 365 / Outlook",
    host: "smtp.office365.com",
    port: 587,
    secure: false,
    hint: "Your Microsoft 365 admin must turn on \"Authenticated SMTP\" for this mailbox.",
  },
  {
    key: "zoho",
    label: "Zoho Mail",
    host: "smtp.zoho.com",
    port: 465,
    secure: true,
    hint: "Accounts in other regions use their own server, e.g. smtp.zoho.eu or smtp.zoho.in.",
  },
  {
    key: "other",
    label: "Other",
    host: "",
    port: 587,
    secure: false,
    hint: "Your email provider lists these as the outgoing (SMTP) server settings.",
  },
];

/** The firm's working week. Days are numbered like Date.getDay(): 0 = Sunday ... 6 = Saturday. */
export interface WorkWeek {
  /** Days the office is closed */
  daysOff: number[];
  /** Local time the working day ends, "HH:mm", one entry per day from Sunday */
  endOfDay: string[];
}

/** Used until a firm sets its own: Sunday off, days end 17:30, Saturday 16:00 */
export const DEFAULT_WORK_WEEK: WorkWeek = {
  daysOff: [0],
  endOfDay: ["17:30", "17:30", "17:30", "17:30", "17:30", "17:30", "16:00"],
};

export const WEEK_DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const TIME_OF_DAY = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A saved work week with anything missing or invalid taken from the default */
export const normalizeWorkWeek = (saved?: Partial<WorkWeek> | null): WorkWeek => ({
  daysOff: Array.isArray(saved?.daysOff)
    ? saved.daysOff.filter(
        (d, i, all) => Number.isInteger(d) && d >= 0 && d <= 6 && all.indexOf(d) === i,
      )
    : [...DEFAULT_WORK_WEEK.daysOff],
  endOfDay: DEFAULT_WORK_WEEK.endOfDay.map((fallback, day) => {
    const value = saved?.endOfDay?.[day];
    return typeof value === "string" && TIME_OF_DAY.test(value) ? value : fallback;
  }),
});

/** True when the office is closed on this date (local time) */
export const isDayOff = (date: Date, workWeek: WorkWeek): boolean =>
  workWeek.daysOff.includes(date.getDay());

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
  emails: BrandingEmailSettings;
  /** Days off and when each working day ends (Settings → Branding → Working week) */
  workWeek: WorkWeek;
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
  emails: { senderName: "", routes: emptyMailRoutes() },
  workWeek: normalizeWorkWeek(),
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
