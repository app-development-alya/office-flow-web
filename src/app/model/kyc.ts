export interface KYC {
  id: string; // Assuming you're using Firebase-generated IDs
  type: string;
  isKYC?: boolean | number;
  description?: string;
  expiry?: Date | null;
  goaml_run_by: Date | null; // To support soft deletion
}
