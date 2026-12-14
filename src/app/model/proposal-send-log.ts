export interface ProposalSendLog {
  id?: number;
  proposalId?: number | string;
  sentTo?: string; // comma-separated emails or 'manual-followup'
  sentCc?: string | null;
  type?: "email" | "whatsapp" | "call" | "manual" | string;
  sentAt?: string | Date;
  sentBy?: string | null;
  notes?: string | null;
  // joined from users table
  sentByFirstName?: string;
  sentByLastName?: string;
}
