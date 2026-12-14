import { Pagination } from "./company-service";

export interface Message {
  id?: number;
  senderId?: string;
  receiverId?: string;
  message?: string;
  readStatus?: string | number;
  createdAt?: string;
}

export interface MessageResponse {
  messages?: Message[];
  pagination?: Pagination;
}
