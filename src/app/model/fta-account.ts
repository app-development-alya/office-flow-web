export type FtaLoginMethod = "EMAIL_PASSWORD" | "UAE_PASS" | "TAX_AGENT_LINK";

export interface FtaAccount {
  id: string;
  companyId: string;
  loginMethod: FtaLoginMethod;
  username?: string | null;
  registeredEmail?: string | null;
  registeredMobile?: string | null;
  notes?: string | null;
  lastVerifiedAt?: string | null;
  updatedAt?: string;
  hasPassword: boolean; // the password itself is never sent on load
}

export interface FtaAccountPayload {
  loginMethod: FtaLoginMethod;
  username?: string | null;
  password?: string; // omit to keep the existing one
  registeredEmail?: string | null;
  registeredMobile?: string | null;
  notes?: string | null;
  lastVerifiedAt?: string | null;
}
