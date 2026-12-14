import { User } from "./user";

export interface ServiceComment {
  id?: string;
  comment?: string;
  firstName?: string;
  lastName?: string;
  companyServiceId?: string;
  createdAt?: string;
  userId?: string;
}
