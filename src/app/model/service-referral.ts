export interface ServiceReferral {
  id: string;
  employeeId: string;
  referToFirstName: string;
  referToLastName: string;
  message: string;
  referredBy: string;
  referredByFirstName?: string;
  referredByLastName?: string;
  createdAt: string;
}
