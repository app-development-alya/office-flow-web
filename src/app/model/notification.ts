export interface UserNotification {
  id?: number;
  userId?: string;
  type?: string;
  title?: string;
  message?: string;
  readStatus?: string | number;
  createdAt?: string;
  assignee?: string;
  assigner?: string;
}

export interface UserNotificationResponse {
  unreadCount?: number;
  notifications?: UserNotification[];
  totalCount?: number;
  totalPages?: number;
}
