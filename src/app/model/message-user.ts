export interface MessageUser {
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  designation?: string;
  imageUrl?: string;
  birthday?: string;
  unreadCount?: number;
}

export interface MessageUserResponse {
  data?: MessageUser[];
}
